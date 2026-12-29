// Silent parallel tap. Send complete stereo PCM blocks to the main thread.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.pcm = new Int16Array(32768);
    this.used = 0;
    this.done = false;
    this.port.onmessage = () => {
      this.done = true;
      if (this.used) this.port.postMessage(this.pcm.slice(0, this.used));
      this.port.postMessage(null);
    };
  }
  process([channels]) {
    if (this.done) return false;
    const [left, right = left] = channels;
    if (!left) return true;
    for (let i = 0; i < left.length; i++) {
      this.pcm[this.used++] = Math.round(Math.max(-1, Math.min(1, left[i])) * 32767);
      this.pcm[this.used++] = Math.round(Math.max(-1, Math.min(1, right[i])) * 32767);
      if (this.used === this.pcm.length) {
        this.port.postMessage(this.pcm, [this.pcm.buffer]);
        this.pcm = new Int16Array(32768);
        this.used = 0;
      }
    }
    return true;
  }
}
registerProcessor('your-files-stereo', Capture);
