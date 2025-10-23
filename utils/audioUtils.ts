
/**
 * Decodes a base64 string into a Uint8Array.
 */
export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Decodes raw PCM audio data into an AudioBuffer for playback.
 * The Gemini Live API sends a stream of raw PCM audio data.
 * It is not a standard file format like .wav, .mpeg, or .mp3; it contains no header information.
 */
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

/**
 * Encodes an AudioBuffer into a WAV file format.
 */
export function encodeWAV(buffer: AudioBuffer): DataView {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  let result: Int16Array;
  if (buffer.numberOfChannels === 2) {
    // Interleave channels
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    result = new Int16Array(left.length + right.length);
    for (let i = 0, j = 0; i < left.length; i++) {
      result[j++] = left[i] * 0x7fff;
      result[j++] = right[i] * 0x7fff;
    }
  } else {
    // Mono
    const channelData = buffer.getChannelData(0);
    result = new Int16Array(channelData.length);
    for (let i = 0; i < channelData.length; i++) {
      result[i] = channelData[i] * 0x7fff;
    }
  }

  const dataLength = result.length * (bitDepth / 8);
  const bufferLength = 44 + dataLength;
  const dataView = new DataView(new ArrayBuffer(bufferLength));

  function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  let offset = 0;
  writeString(dataView, offset, 'RIFF'); offset += 4;
  dataView.setUint32(offset, 36 + dataLength, true); offset += 4;
  writeString(dataView, offset, 'WAVE'); offset += 4;
  writeString(dataView, offset, 'fmt '); offset += 4;
  dataView.setUint32(offset, 16, true); offset += 4;
  dataView.setUint16(offset, format, true); offset += 2;
  dataView.setUint16(offset, numChannels, true); offset += 2;
  dataView.setUint32(offset, sampleRate, true); offset += 4;
  dataView.setUint32(offset, sampleRate * numChannels * (bitDepth / 8), true); offset += 4;
  dataView.setUint16(offset, numChannels * (bitDepth / 8), true); offset += 2;
  dataView.setUint16(offset, bitDepth, true); offset += 2;
  writeString(dataView, offset, 'data'); offset += 4;
  dataView.setUint32(offset, dataLength, true); offset += 4;

  for (let i = 0; i < result.length; i++, offset += 2) {
    dataView.setInt16(offset, result[i], true);
  }

  return dataView;
}