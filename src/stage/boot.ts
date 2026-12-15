// Its own <script> in the page, so the browser fetches the 3D code at the same time as the page script
// instead of after it. Whichever arrives first waits for the other.
import { mount } from './stage';

// Handed over in a task of its own: reading this file's code and opening the graphics context are each a
// noticeable piece of work on a phone, and the page gets to draw a frame between them.
setTimeout(() => {
  window.__stageMount = mount;
  window.__stage?.(mount);
}, 0);
