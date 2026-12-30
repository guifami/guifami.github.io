import { DOCUMENT, Injectable, inject } from '@angular/core';
import { addressOf } from '../domain/address';
import { MOVEMENTS, type Mix, type MovementId } from '../domain/score';
import { Sound } from '../ports/sound';

@Injectable()
export class WebSound extends Sound {
  private readonly document = inject(DOCUMENT);
  private context?: AudioContext;
  private node?: AudioWorkletNode;
  private last: { id: MovementId; tick: number; at: number } | null = null;
  private volume = 0;

  async start(): Promise<void> {
    this.volume = 0.9;
    if (this.context) return void (await this.context.resume());
    const context = (this.context = new AudioContext({ latencyHint: 'interactive' }));
    // Inside the gesture, or some phones never let it sound.
    const awake = context.resume();
    await context.audioWorklet.addModule(addressOf('audio/band.js', this.document.baseURI));
    this.node = new AudioWorkletNode(context, 'band', { numberOfInputs: 0, outputChannelCount: [2] });
    this.node.port.onmessage = ({ data }: MessageEvent<{ id: MovementId; tick: number; at: number }>) => (this.last = data);
    this.node.connect(context.destination);
    await awake;
  }
  stop(): void {
    this.volume = 0;
    this.node?.port.postMessage({ mix: {}, rest: 1, volume: 0 });
    const { context } = this;
    setTimeout(() => this.volume === 0 && context?.suspend(), 600);
  }
  mix(mix: Mix, movement: MovementId, rest: number): void {
    this.node?.port.postMessage({ mix, movement, rest, volume: this.volume });
  }
  step(step: number, force: number): void {
    if (this.volume) this.node?.port.postMessage({ step, force });
  }
  place(): { id: MovementId; tick: number } | null {
    const { context, last } = this;
    if (!context || context.state !== 'running' || !last || !this.volume) return null;
    // What is heard now left the player a little while ago.
    return { id: last.id, tick: Math.max(0, last.tick + ((context.currentTime - last.at - (context.outputLatency || 0.02)) * MOVEMENTS[last.id].bpm) / 15) };
  }
}
