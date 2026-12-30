import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, NgZone, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { brandsOf } from '../../domain/brands';
import { LANGUAGES, type Fact } from '../../domain/content';
import { PATHS } from '../../domain/head';
import { PHONE, type PhaseId, STAGE, type SetId } from '../../domain/journey';
import { layPanels, tileAt } from '../../domain/panels';
import { SKILLS } from '../../generated/content';
import { NAME } from '../../generated/name';
import { Keeper } from '../../ports/keeper';
import { type Frame, Theater } from '../../ports/theater';
import { Book } from '../../state/book';
import { Game } from '../../state/game';
import { Brand } from '../brand/brand';
import { Contact } from '../contact/contact';
import { Crates } from '../crates/crates';
import { FactCard } from '../fact/fact-card';
import { IncidentPanel } from '../incident/incident-panel';
import { styleOf } from '../../domain/themes';
import { Skills } from '../skills/skills';
import { Hud } from '../hud/hud';
import { Marks } from '../marks/marks';
import { Controls } from './controls';

const ORDER: readonly { id: PhaseId; sets: readonly SetId[] }[] = [
  { id: 'violao', sets: ['infancia', 'natal', 'troca', 'teatro'] }, { id: 'noar', sets: ['tv', 'programas', 'telas'] }, { id: 'conversor', sets: ['conversor'] }, { id: 'cidade', sets: ['cidade'] },
  { id: 'habilidades', sets: ['paineis'] }, { id: 'pix', sets: ['pix'] }, { id: 'formacao', sets: ['formacao'] }, { id: 'loja', sets: ['loja'] }, { id: 'piano', sets: ['piano'] }, { id: 'show', sets: ['show'] },
];

@Component({
  selector: 'app-game',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgOptimizedImage, Brand, FactCard, Skills, Crates, IncidentPanel, Contact, Hud, Marks],
  providers: [Controls],
  templateUrl: './game-page.html',
  styleUrl: './game-page.css',
  host: { '[class.game]': 'game.playing()', '[class.drawn]': 'drawn()', '[class.started]': 'started() && drawn()', '[class.loading]': 'loading()' },
})
export class GamePage {
  protected readonly book = inject(Book);
  protected readonly game = inject(Game);
  private readonly theater = inject(Theater);
  private readonly keeper = inject(Keeper);
  private readonly document = inject(DOCUMENT);
  private readonly controls = inject(Controls);
  private readonly zone = inject(NgZone);
  private readonly route = inject(ActivatedRoute);
  private readonly world = viewChild<ElementRef<HTMLElement>>('world');
  private readonly marks = viewChild(Marks);

  protected readonly languages = LANGUAGES.map((id) => ({ id, path: '/' + PATHS.game[id].replace(/\/$/, '') }));
  protected readonly phases = ORDER.map((phase) => ({ ...phase, style: styleOf(phase.id), brands: brandsOf(phase.id), facts: this.game.facts.filter((f) => f.place && phase.sets.includes(f.place.set)) }));
  protected readonly name = NAME;
  protected readonly loose = this.game.facts.filter((f) => !f.place && (f.kind === 'education' || f.kind === 'profile'));
  protected readonly contact = this.game.facts.find((f) => f.action === 'contact')!;
  protected readonly drawn = signal(false);
  protected readonly started = computed(() => this.game.place() > 1.2 || this.game.plugged());
  protected readonly nearId = computed(() => (this.game.playing() ? this.game.near()?.id : null));
  private readonly wall = layPanels(SKILLS);
  protected readonly skill = computed(() => {
    if (this.game.leg().id !== 'paineis' || this.game.checkpoint()) return null;
    return tileAt(this.wall, this.game.inside())?.id ?? null;
  });
  /** In front of the telephone, once the payment breaks. */
  protected readonly boss = computed(() => this.game.leg().id === 'pix' && this.game.inside() > PHONE.breaks + 0.35 && this.game.inside() < 50.8);
  /** When the camera comes back to the front of the stage, the contact opens and stays. */
  protected readonly talking = computed(() => this.game.phase() === 'show' && !this.game.checkpoint() && this.game.inside() > STAGE.card);
  /** Why this is a page to read, when it could be a game. */
  private readonly reading = signal<'wish' | 'failed' | 'unable' | null>(null);
  /** The place where the visitor is did not arrive yet. */
  private readonly waiting = signal(false);
  protected readonly note = computed(() => {
    const { notes } = this.book.words();
    const why = this.reading();
    return why ? notes[why] : this.game.playing() && this.waiting() && !this.loading() ? notes.waiting : '';
  });
  /** Everything that the beginning needs is here: this place and the next one. */
  private readonly full = signal(false);
  /** From 0 to 100, for who is waiting. */
  protected readonly part = signal(0);
  /** Who wants to go before the 3D is ready sees how much is missing. Who is still reading the cover is left alone. */
  protected readonly loading = computed(() => this.game.playing() && (this.full() ? this.waiting() : this.started() && (!this.drawn() || this.game.place() < 1.2 || this.waiting())));
  /** A few metres with their own hands, and nobody needs the hint anymore. */
  private readonly learned = signal(false);
  private readonly calm = signal(true);
  protected readonly hint = computed(() => this.game.playing() && this.drawn() && !this.loading() && !this.learned() && (!this.started() || this.calm()) && this.game.place() < this.game.road.length - 3);
  /** The photograph of the first frame, for who arrives at the beginning of the story. */
  protected readonly door = signal(true);
  /** What waits for the first picture. */
  private then?: () => void;
  private wheel = 0;
  private last = 0;
  private still = 0;
  private listening = false;

  constructor() {
    afterNextRender(() => {
      this.route.fragment.subscribe((it) => it && this.find(it));
      const { classList } = this.document.documentElement;
      if (classList.contains('game')) void this.open();
      else this.reading.set(classList.contains('unable') ? 'unable' : 'wish');
    });
    inject(DestroyRef).onDestroy(() => this.leave());
    effect(() => {
      const id = this.skill();
      const index = this.wall.tiles.findIndex((t) => t.id === id);
      this.game.act('paineis', 'lit', index + 1);
      this.game.panel.set(this.wall.tiles[index]?.group);
    });
  }

  private async open(): Promise<void> {
    const window = this.document.defaultView!;
    this.document.documentElement.classList.add('game');
    this.reading.set(null);
    this.game.playing.set(true);
    // The height of the page exists from now on, so the browser can go back to where the visitor was.
    this.document.documentElement.style.setProperty('--road', `${this.game.road.height}px`);
    const hash = window.location.hash.slice(1);
    if (hash) this.find(hash);
    if (this.game.road.placeAt(window.scrollY) > 1) this.shut();
    if (!this.listening) this.controls.listen((id) => this.touch(id));
    this.listening = true;
    this.zone.runOutsideAngular(() => (this.wheel = window.requestAnimationFrame((t) => this.turn(t))));
    try {
      await this.theater.open(this.world()!.nativeElement, this.game.road.placeAt(window.scrollY), (error) => this.zone.run(() => this.fail(error)));
    } catch (error) {
      this.fail(error);
    }
  }
  private fail(error: unknown): void {
    console.warn('The world could not be drawn. The page goes on as text.', error);
    this.stop();
  }
  private turn(now: number): void {
    const window = this.document.defaultView!;
    this.wheel = window.requestAnimationFrame((t) => this.turn(t));
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000);
    this.last = now;
    if (!this.loading()) this.controls.push(dt);
    const frame = this.game.turn(window.scrollY, dt, this.drawn());
    this.wait(frame.place, dt);
    this.teach(frame, dt);
    const drew = this.theater.draw(frame);
    this.still = drew ? 0 : this.still + dt;
    if (this.waiting() !== this.still > 0.7) this.waiting.set(this.still > 0.7);
    if (!drew) return;
    if (!this.drawn()) {
      this.drawn.set(true);
    }
    if (this.then && this.full()) {
      this.then();
      this.then = undefined;
    }
    this.marks()?.follow(this.theater, frame.place);
  }
  private waited = 0;
  /** Counts what has arrived. The picture that is already there goes on being drawn. */
  private wait(place: number, dt: number): void {
    if (this.full() && !this.waiting()) return;
    const ahead = !this.full() && place < 1.2;
    const done = this.theater.progress(place, ahead);
    this.waited = this.loading() ? this.waited + dt : 0;
    // The network may lose the next place. What is already here is enough to begin, and the rest is asked for again.
    if (done >= 0.999 || (this.drawn() && this.waited > 15)) this.full.set(true);
    // While the graphics card prepares the colours it tells nothing, so the line goes on a little by itself.
    const alive = Math.min(0.07, (1 - done) * 0.4) * (1 - Math.exp(-this.waited / 4));
    const part = Math.round(Math.min(0.99, done + alive) * 100);
    if (part !== this.part() && (part > this.part() || this.waited <= dt)) this.part.set(part);
  }
  private walked = 0;
  private quiet = 0;
  private was = NaN;
  private teach({ place }: Frame, dt: number): void {
    if (this.learned()) return;
    const gone = Math.abs(place - this.was);
    this.was = place;
    if (gone < 1.5 && !this.controls.gliding) this.walked += gone;
    this.quiet = gone > 0.002 || this.controls.gliding ? 0 : this.quiet + dt;
    if (this.calm() !== this.quiet > 1.2) this.calm.set(this.quiet > 1.2);
    if (this.walked > 14) this.learned.set(true);
  }
  /** Without the photograph, that is only of the beginning. */
  private shut(): void {
    this.door.set(false);
    this.document.documentElement.classList.remove('pictured');
  }
  private leave(): void {
    this.shut();
    this.document.defaultView?.cancelAnimationFrame(this.wheel);
    this.theater.close();
    this.game.playing.set(false);
    if (this.game.sounding()) void this.game.setSound(false).then(() => this.keeper.write('sound', 'on'));
  }

  /** From a link: a fact, a phase, or a skill. */
  protected find(id: string): void {
    const fact = this.game.facts.find((f) => f.id === id && f.place);
    const phase = this.game.road.legs.find((l) => l.phase === id);
    const tile = this.wall.tiles.find((t) => `skill-${t.id}` === id);
    if (!this.game.playing()) return this.document.getElementById(id)?.scrollIntoView();
    if (fact) this.game.visit(fact);
    else if (tile) this.game.goTo(this.game.road.of('paineis', (tile.from + tile.to) / 2));
    else if (phase) this.game.goTo(phase.from + 2.5);
  }
  /** Who walks with the Tab key also walks in the world. */
  protected focus(fact: Fact): void {
    if (this.game.playing() && this.nearId() !== fact.id) this.game.visit(fact);
  }
  private touch(id: string): void {
    if (id === 'act') this.document.querySelector<HTMLElement>('app-fact.near summary, app-fact.near button')?.click();
  }

  protected async start(): Promise<void> {
    // From the page to read, the same button opens the game. Only where there is no 3D it goes to the text.
    if (this.reading() === 'unable') return this.document.getElementById('violao')?.scrollIntoView({ behavior: 'smooth' });
    if (!this.game.playing() && !this.play()) return;
    if (this.started()) return;
    void this.game.plug();
    // First the lights of the city come on, once there is something to see. Then the camera goes along the avenue and in through the window,
    // unless the visitor is already moving.
    const go = () => void setTimeout(() => this.game.place() < 1.2 && this.controls.glide(this.game.road.startOf('violao') + 5), 1900);
    if (this.drawn() && this.full()) go();
    else this.then = go;
  }
  /** The world went away: the page goes on as text. */
  private stop(): void {
    this.leave();
    this.document.documentElement.classList.remove('game');
    this.drawn.set(false);
    this.waiting.set(false);
    this.full.set(false);
    this.part.set(0);
    this.reading.set('failed');
    this.document.defaultView?.scrollTo({ top: 0, behavior: 'instant' });
  }
  /** Opens the game from the page to read. False when the page has to come again for that. */
  protected play(): boolean {
    const window = this.document.defaultView!;
    this.keeper.write('mode', 'play');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (this.reading() === 'wish') return void this.open(), true;
    window.location.reload();
    return false;
  }
}
