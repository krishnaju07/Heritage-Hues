/**
 * Let the browser paint and handle input before continuing (progress bars, the Cancel
 * button). Waits for the next frame, with a timer fallback so work never stalls in a
 * background tab where animation frames are paused.
 * @returns {Promise<void>}
 */
export function yieldToBrowser() {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(finish, 0));
    setTimeout(finish, 50);
  });
}
