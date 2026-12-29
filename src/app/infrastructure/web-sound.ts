import { DOCUMENT, Injectable, inject } from '@angular/core';
import { addressOf } from '../domain/address';
import type { Mix } from '../domain/score';
import { Sound, type Voice } from '../ports/sound';

@Injectable()
export class WebSound extends Sound {
  private readonly document = inject(DOCUMENT);
  private context?: AudioContext;
  private node?: AudioWorkletNode;
  private drift: number | null = null;
  private volume = 0;

  async start(): Promise<void> {
    this.volume = 0.9;
    if (this.context) return void (await this.context.resume());
    const context = (this.context = new AudioContext({ latencyHint: 'interactive' }));
    // Inside the gesture, or some phones never let it sound.
    const awake = context.resume();
    await context.audioWorklet.addModule(addressOf('audio/band.js', this.document.baseURI));
    this.node = new AudioWorkletNode(context, 'band', { numberOfInputs: 0, outputChannelCount: [2] });
    this.node.port.onmessage = ({ data }: MessageEvent<{ song: number; at: number }>) => (this.drift = data.song - data.at);
    this.node.connect(context.destination);
    await awake;
  }
  stop(): void {
    this.volume = 0;
    this.node?.port.postMessage({ mix: {}, rest: 1, volume: 0 });
    const { context } = this;
    setTimeout(() => this.volume === 0 && context?.suspend(), 600);
  }
  mix(mix: Mix, rest: number): void {
    this.node?.port.postMessage({ mix, rest, volume: this.volume });
  }
  play(voice: Voice, note: number, force: number): void {
    if (this.volume) this.node?.port.postMessage({ voice, note, force });
  }
  time(): number | null {
    const { context, drift } = this;
    if (!context || context.state !== 'running' || drift === null || !this.volume) return null;
    // What is heard now left the player a little while ago.
    return Math.max(0, context.currentTime + drift - (context.outputLatency || 0.02));
  }
}
