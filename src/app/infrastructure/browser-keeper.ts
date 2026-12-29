import { Injectable } from '@angular/core';
import { Keeper } from '../ports/keeper';

@Injectable()
export class BrowserKeeper extends Keeper {
  read(key: string): string | null {
    try {
      return localStorage.getItem(`plugado.${key}`);
    } catch {
      return null;
    }
  }
  write(key: string, value: string): void {
    try {
      localStorage.setItem(`plugado.${key}`, value);
    } catch {
      // Private windows may refuse. The game goes on without memory.
    }
  }
  jot(key: string, value: string): void {
    try {
      sessionStorage.setItem(`plugado.${key}`, value);
    } catch {
      // The same.
    }
  }
}
