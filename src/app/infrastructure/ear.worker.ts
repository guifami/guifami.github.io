/// <reference lib="webworker" />
import { addressOf } from '../domain/address';
import { Ear, type EarFile, fromHalf } from '../domain/ear';

let ear: Ear | undefined;
addEventListener('message', async ({ data }: MessageEvent<{ id: number; base?: string; text?: string }>) => {
  try {
    if (data.base) {
      const get = async (name: string) => {
        const answer = await fetch(addressOf(`models/${name}`, data.base!));
        if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
        return answer;
      };
      const [file, bytes] = await Promise.all([get('dog.json').then((r) => r.json() as Promise<EarFile>), get('dog.bin').then((r) => r.arrayBuffer())]);
      ear = new Ear(file, fromHalf(bytes));
      postMessage({ id: data.id, value: file });
    } else postMessage({ id: data.id, value: ear!.hear(data.text!) });
  } catch (error) {
    postMessage({ id: data.id, error: String(error) });
  }
});
