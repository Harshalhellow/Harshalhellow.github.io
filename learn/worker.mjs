import { train } from './engine.mjs';

self.onmessage = ({ data }) => {
  for (const result of train(data.module, data.seed)) self.postMessage(result);
};
