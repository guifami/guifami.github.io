import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BRANDS, type BrandId } from '../../domain/brands';

/** The mark of a company or a school. Its name is always written next to it, so the picture says nothing to a screen reader. */
@Component({
  selector: 'app-brand',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<img [src]="'logos/' + id() + '.svg'" alt="" [style.height.rem]="height()" [style.aspect-ratio]="brand().ratio" />`,
  styles: `
    :host { display: inline-grid; place-items: center; background: var(--plate, #fff); border-radius: 0.5rem; padding: 0.55rem 0.75rem; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    img { display: block; }
  `,
  host: { '[style.--plate]': 'brand().plate' },
})
export class Brand {
  readonly id = input.required<BrandId>();
  /** Side of the square with the same area, in rem: so a wide mark weighs as much as a tall one. */
  readonly size = input(3);
  protected readonly brand = computed(() => BRANDS[this.id()]);
  protected readonly height = computed(() => +(this.size() / Math.sqrt(this.brand().ratio)).toFixed(3));
}
