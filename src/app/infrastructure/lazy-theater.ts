import type { SetId } from '../domain/journey';
import { DOCUMENT, Injectable, inject } from '@angular/core';
import type { ThreeTheater } from '../../world/three-theater';
import { Keeper } from '../ports/keeper';
import { type Frame, Theater } from '../ports/theater';
import { freshen, settled } from './fresh';

/** How many times the world is built again on the same visit, before the page gives up. */
const TRIES = 3;

/** Three.js is heavy, so it only comes after the page is already there. When the graphics card fails, another canvas takes the place of the one that was lost. */
@Injectable()
export class LazyTheater extends Theater {
  private readonly document = inject(DOCUMENT);
  private readonly keeper = inject(Keeper);
  private host?: HTMLElement;
  private stage?: ThreeTheater;
  /** The same one, before its first picture. */
  private coming?: ThreeTheater;
  private gone: (error: unknown) => void = () => undefined;
  private place = 0;
  private falls = 0;
  private drew = false;
  /** The part of the wait that is the script of the 3D. */
  private script = 0;

  async open(host: HTMLElement, place: number, gone: (error: unknown) => void): Promise<void> {
    [this.host, this.gone, this.place, this.falls, this.drew] = [host, gone, place, 0, false];
    try {
      await this.raise(new URLSearchParams(this.document.location.search).has('webgl'));
    } catch (error) {
      await this.refuse(error);
    }
  }
  /** Builds the world with the best that this browser has. If that does not work, with what every browser has. */
  private async raise(webgl: boolean): Promise<void> {
    const { host } = this;
    const { ThreeTheater } = await import('../../world/three-theater');
    this.script = 1;
    // Closed in the meantime.
    if (!host || host !== this.host) return;
    // A canvas that was already used one way does not accept the other.
    const canvas = this.document.createElement('canvas');
    host.replaceChildren(canvas);
    const stage: ThreeTheater = new ThreeTheater(canvas, this.document.baseURI, this.keeper.read('level'), (level) => this.keeper.write('level', level), (error) => void this.rebuild(stage, webgl, error));
    this.coming = stage;
    try {
      await stage.open(this.place, webgl);
    } catch (error) {
      stage.close();
      if (webgl) throw error;
      console.warn('The best way to draw did not work. Trying the older one.', error);
      return this.raise(true);
    }
    if (host === this.host) this.stage = stage;
    else stage.close();
  }
  /** The card was lost while drawing: the computer slept, the driver restarted, or another program took it. */
  private async rebuild(stage: ThreeTheater, webgl: boolean, error: unknown): Promise<void> {
    if (this.stage !== stage) return;
    console.warn('The picture was lost. Drawing it again.', error);
    this.stage = undefined;
    stage.close();
    try {
      if (++this.falls > TRIES) throw error;
      // The first time may be bad luck. When nothing ever appeared, or it happens again, the older way is safer.
      await this.raise(webgl || !this.drew || this.falls > 1);
    } catch (again) {
      await this.refuse(again).catch((last) => this.gone(last));
    }
  }
  /** Maybe this copy of the page is old. If a new one is coming, there is nothing else to do here. */
  private refuse(error: unknown): Promise<void> {
    return freshen() ? new Promise(() => undefined) : Promise.reject(error);
  }

  draw(frame: Frame): boolean {
    this.place = frame.place;
    const drawn = this.stage?.draw(frame) ?? false;
    if (drawn && !this.drew) {
      this.drew = true;
      settled();
    }
    return drawn;
  }
  progress(place: number, ahead: boolean): number {
    return 0.1 * this.script + 0.9 * ((this.stage ?? this.coming)?.progress(place, ahead) ?? 0);
  }
  point(set: SetId, at: readonly [number, number, number]): { x: number; y: number } | null {
    return this.stage?.point(set, at) ?? null;
  }
  close(): void {
    this.stage?.close();
    this.stage = this.coming = this.host = undefined;
  }
}
