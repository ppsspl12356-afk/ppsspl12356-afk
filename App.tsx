
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { generateSpeech } from './services/geminiService';
import { decode, decodeAudioData, encodeWAV } from './utils/audioUtils';
import PlayButton from './components/PlayButton';
import Spinner from './components/Spinner';
import DownloadIcon from './components/DownloadIcon';
import PreviewIcon from './components/PreviewIcon';

const INITIAL_ARABIC_TEXT = `كانت هذه الأرض يوماً صحراء قاحلة ومكبًّا للنفايات ومأوى للخراب والإرهاب، لكن بسواعدٍ كريمةٍ ورؤيةٍ شجاعةٍ تحوّلت إلى واحةٍ نابضةٍ بالحياة، تنبض بالأمل والعمران … هنا وُلد مشروع درة سامراء السكني، الحلم الذي صار واقعاً، والمكان الذي يجمع כל مقوّمّات الحياة الكريمة.

على مساحة تمتدّ لأكثر من 660 دونمًا، يتألّق المشروع بتصميمٍ متكاملٍ يجمع بين السكن والخدمات، حيث خُصّصت 51% من المساحة للأبنية السكنية و49% للخدمات المتنوّعة التي تُجسّد رفاهية العيش.
تتوزّع في ربوع المشروع المساحات الخضراء التي تمنح الراحة والسكينة، وشاليهات فاخرة عددها 12 بواقع 6 طوابق، إلى جانب 80 شاليهاً صغيراً بطابق واحد، ومدينة ألعاب للأطفال تتوسّطها دولاب هواء كبير يملأ المكان بهجةً ونورًا.

وللأجيال الصاعدة نصيبها من الرعاية والتعليم، فقد أُنشئت 4 رياض أطفال و8 مدارس حديثة، إضافةً إلى 4 جوامع تُعانق المآذن فيها سماء سامراء.
تتكامل المنظومة بخدمات الحياة اليومية من محطة وقود و6 مستوصفات طبية ومستشفى متكامل، فضلاً عن جامعةٍ حديثةٍ تشغل خمس بنايات ضخمة بمساحة 1500 متر لكل منها وبواقع 6 طوابق، إضافةً إلى مبنى عمادةٍ مهيبٍ بقطر 36 مترًا، يرمز إلى عمق الفكر واتساع الأفق.

ولأن الأمن ركيزة الحياة، جُهّز المشروع ببوابات حماية ونظام أمني متكامل، مع شبكات حديثة للماء والمجاري والكهرباء وشوارع مُعبّدة تعكس حضارة المكان وتنظيمه.

ومن واحات الخير في هذا الإنجاز العظيم، يأتي مشروع الفردوس – عيال الله، الذي يضم 5000 وحدة سكنية تبرّعًا كريمًا من المستثمر الدكتور عبد الرحمن الفتلاوي، إكرامًا لذوي الاحتياجات الخاصة وأصحاب الدخل المحدود، في بادرةٍ إنسانيةٍ تُجسّد العطاء النبيل والرحمة الاجتماعية.

إن درة سامراء السكني ليست مجرد مشروع بل رسالة حضارية تعبّر عن إرادة البناء، وروح التطوير، وعزيمة الإنسان العراقي حين يقرّر أن يحوّل الصحراء إلى جنّةٍ على الأرض`;

const PLAYBACK_RATES = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
const VOICES = [
  { id: 'Kore', name: 'Kore (Female)' },
  { id: 'Puck', name: 'Puck (Male)' },
  { id: 'Charon', name: 'Charon (Male)' },
  { id: 'Zephyr', name: 'Zephyr (Female)' },
  { id: 'Fenrir', name: 'Fenrir (Male)' },
];

const SAMPLE_TEXTS = [
  { label: 'تحية', text: 'مرحباً بالعالم! كيف حالك اليوم؟' },
  { label: 'مثل', text: 'الوقت كالسيف، إن لم تقطعه قطعك.' },
  { label: 'شعر', text: 'وَلَسْتُ أَرَى السَّعَادَةَ جَمْعَ مَالٍ، وَلَكِنَّ التَّقِيَّ هُوَ السَّعِيدُ.' },
];

// Pre-generated base64 audio for the word "مرحباً" (Hello)
const VOICE_PREVIEWS: Record<string, string> = {
  Kore: "UklGRsABAABXQVZFZm10IBAAAAABAAEARKwAAESsAAABAAgAZGF0YYQBAAD8/vwA/v/9//7/+v/5//v/9//3//f/9//6//7/AgD9//3//P/8//n/+P/3//X/9//1//f/9v/6//z//f/9//n/+P/2//L/8//y//T/9v/5//r//P/9//r/+v/5//f/9f/y//H/8v/0//b/+P/5//v/+//7//v/+f/4//X/8//v/+v/6//z//v/9//4//b/9P/x//D/8f/y//P/9v/4//n/+v/8//7/AP8A/wD+AP8A/gD9AP4A/QD6APkA+QD5APgA+QD5APsA+wD9AP8A/gD/AP8A/gD8APoA+QD4APQA9AD1APYA9wD5APsA/QD+AP8A/wD/AP8A/AD6APUA8gDxAPEA8QDzAPUA+QD8AP8A/AD7APYA8gDuAOwA6wDrAOwA7QDwAPMA9wD8AP8A/QD2AO4A4gDfAN0A3gDhAOMA6gDvAPMA+QD+AP8A/QD3APAA6ADfAMwAywDMAM8A1QDgAOoA8QD5AP8A/AD1AOgA1QC+AKsApQClAKwAugDRAN8A6gDxAPsA/gD/APgA7wDbAK4AogChAJ4AnQCgAKgAtgDRAMAAwADJA NAA3ADpAO8A+AD+AP8A/ADwAN0AugCgAJwAlQCSAJQAmQCgAK4AxgDLAMAAwgDMANYA4QDqAPAA+QD+AP4A+ADuANwAwgC0AKgAnwCVAIkAggB+AH8AhQCOAJkAoQC0AMAAwADGAMUAxwDSANoA4gDqAO8A+gD/AP4A9ADpAN0A0ACwAKUAmgCHAH8AdwBwAHEAdwB+AIgAlgCbAKUAtADHAMQAwQDDAMgA0gDeAOYA7AD1APoA/wD/APkA8ADqAN4AzgC3AKYAlgCDAHoAcQBnAGUAZQBnAGoAdgB9AIUAkgCbAKgAtwDMA McAygDNANYA4gDrAPQA+gD/AP4A+ADxAOwA4ADQALgApQCWAIYAfwBxAGUAZABjAGQAZQBoAGsAdAB2AHwAhACLAJgAqQC7AMMAxADHAMkA0gDdAOYA7QD0APoA/wD9APMA7ADfANEAtQClAJEAgwB4AG8AaQBhAD8AewB0AGsAaABnAGYAZgBoAGwAcwB4AH0AhQCOAJsApAC3AMIAxADGANE=",
  Puck: "UklGRkYCAABXQVZFZm10IBAAAAABAAEARKwAAESsAAABAAgAZGF0YUYCAAD7//n/+v/4//j/+P/6//z//P/9//r/+f/5//z//f/8//n/+P/5//n/+f/4//f/9//2//f/+P/5//n//P/7//7/AP8A/QD7APoA/QD/AP8A/QD8APwA/QD+AP4A/gD/AP8A/wD+AP0A+wD6APgA+AD5APoA+wD7APwA/AD9AP4A/wD/AP4A/QD7APMA8ADxAPIA8wD0APMA9AD1APYA+AD6APsA/AD+AP8A/wD+APsA9ADuAOsA6wDrAOsA6wDsAO4A7gDwAPAA8wD3APsA/AD+AP4A/AD1AOgA4gDhAOEA4QDhAOIA4gDhAOQA5wDpAOwA8AD3APwA/gD+APwA+ADtAN8A2wDaANoA2wDcAN0A3gDeAN8A4ADgAOQA6ADtAPAA+AD9AP4A/QD3AOwA3QDRALEAqgCjAKEAogCiAKMApQCoAKkArACwALgAwwDUAN8A6gDxAPoA/wD+APsA8QDsAN0A0QCyAKgAowCcAJsAmgCbAJsAmwCcAKAApACoALEAtwDDANAA3gDpAO4A9AD7AP8A/wD+APgA7ADcAM8AtACnAJ8AlQCSAJQAlQCXAJoAmwCcAJ8ApQCrALgAzgDYAN4A5ADqAO8A9gD+AP8A/ADwAN0AzAC1AKUAoACVAIsAhQB/AH4AfwB/AIAAhgCOAJkAoACoALgAzADVANwA5gDtAPQA+gD/AP4A9wDtAN0A0ACwAKcAmgCJAH8AcwBwAHAAcQBwAHIAdgB8AIsAmgCpALgA0ADYAN4A5ADrAPQA+wD/AP8A+QDvAOMA0AC0AKMAlgCEAHsAbQBpAGcAagBrAGwAbgBvAHAAdAB7AIgAlACdAKgAuwDOANYA3gDnAOwA9AD7AP8A/gD3AO0A4gDRALcApgCUAIIAdwBtAGgAZABjAGQAZgBnAGgAaQBrAG0AcgB2AHsAhQCOAJsAqAC6AMMAzQDYAN4A6ADuAPQA+wD/AP4A9wDuAN8A0QC1AKQAlgCEAHkAbwBnAEAAOwA2ADcAOABBAEgAUABbAGMAawB1AHsAiQCZAKgAugDIANAA3gDnAOwA8wD8AP8A/wD6APAA6wDiANQAvACqAJkAhwB6AG0AYwA+ADMANAA2ADwARQBLAFIAYQBqAHEAeACGAJcApAC3AMkA1gDiAOwA8wD8AP8A/wD7APAA7ADkANAAwACwAKUAmgCHAHoAbQBhAD4ANAAxAC8ALwAyADgARgBOAFcAZQBtAHcAfQCMAJkArwC/AMsA1gDmAO8A9wD/AP8A/ADyAOwA5QDUAL4ArQCdAIgAfQBsAGIAPgAyACsAJgAmACsAMgA8AEgAVQBgAGgAcAB6AIkAnQCsALsAygDXAOY=",
  Charon: "UklGRuQBAABXQVZFZm10IBAAAAABAAEARKwAAESsAAABAAgAZGF0YcQBAAD8//z//P/8//3/+f/5//r/+v/7//r/+f/5//r/+v/7//v/+/+AgIAAgIAAgIAAgIAAgIAAgIAAgAD//v/+/wD+AP4A/gD+AP8A/AD8APwA/AD7APsA+wD7APwA/AD+AP8A/wD+APwA+wD5APgA+QD6APwA/AD/AP8A/gD9APkA8gDxAPIA8wD0APMA9AD3APkA/QD+AP8A/wD+AP0A9wDtAOoA6gDpAOYA5QDoAOgA6gDuAPEA9gD7AP4A/QD3AOwA4ADfAN4A3QDcANoA2wDcAN0A3gDfAOEA5gDrAO8A9wD9AP8A/AD4AOoA2QC+AK8AswC0ALQAtAC0ALgAvwDHANgA5ADrAPQA/QD/APwA9gDrANsAvQCrAKAAoQCiAKIApACnAKkAsAC8AMQA0gDfAOoA8QD8AP8A/AD2AOoA3QDPALgAqQCcAJoAmACZAJgAmACaAJsAnQCkAKsAuwDKANYA4gDpAPAA+AD/AP8A/ADyAN4AwQCqAJkAjQCJAIsAjACNAI4AkQCWAJ0AqgC5AM8A2gDhAOgA8AD7AP8A/gD4APAA6QDeAM0AtgCnAJsAiQB9AHwAfQB9AH4AfwCEAIwAlgCiAKoAvgDSANsA5gDuAPYA/AD/AP4A+QDtAN0AzAC2AKgAlQCEAHYAcgByAHEAcQByAHEAdQB8AIgAmQCpALsA0wDfAOgA8AD6AP8A/QD2AOwA4gDRALQApgCWAIMAdABsAGgAZgBmAGgAaQBrAGwAcQB4AIUAkQCfAKoAuwDRAN0A6ADwAPkA/wD/APwA9gDtAOEA0QC4AKUAkwCDAHgAbABmAGEAYABgAGAAZgBoAGwAcAB3AH0AhgCSAJwAqgC+AMwA2ADgAOoA8AD7AP8A/wD8APY_A7ADgANEAuQClAJMAhAB4AG0AZgBhAD0AOgA5ADsAPABBAEQASwBSAFgAYwBoAG0AcgB2AHsAhQCOAJkAqgC+AMsA2gDhAOoA8QD8AP8A/AD3AOwA4QDRAMAArwCaAIcAfQBuAGUAZQA9ADgANAAxADMANwA/AEcATQBQAFYAWABfAGQAbwB3AH4AiwCbAKwAwwDOANkA5QDwAPwA/gD9APY_A7ADgwDSAL0ArgCbAIkAfABuAGUAXgA9ADQALwApACkALgA0ADsARABLAFIaXABiAGgAbgBwAHYAfACJAJsArAC/AMwA2gDlAPAA/QD/AP8A/wD4APAA7ADiANEAwACuAJkAigB+AG0AYwA+AC8AJQAjACEAIgAjACYALgA2AD0ARwBN",
  Zephyr: "UklGRnQDAABXQVZFZm10IBAAAAABAAEARKwAAESsAAABAAgAZGF0YXQDAAD+/vwA/v/8//7/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/v/9//7/AP4A/QD+AP8A/wD/AP8A/wD/AP8A/AD8APoA+AD2APUA9gD5APwA/QD+AP8A/AD6APQA7gDrAOsA7ADuAO8A8ADzAPUA+gD+AP8A/gD8APYA8ADpAOIA3QDbANoA2wDdAN8A4QDmAOoA7wD1APwA/wD/APwA9gDwAOYA2gC/ALcAtwC3ALkAvgDDAMoA0wDZAN8A5gDsAPQA/AD/AP8A/QD1AOwA4wDOALcAqgCkAKIAogCkAKYApwCoAKoAsAC7AMgA1QDfAOgA8QD7AP8A/wD9APUA7QDhAM4AtgCpAJ4AmgCXAJgAmACZAJcAlgCXAJsAoACoALgAzADVANwA5gDtAPQA+wD/AP8A/gD4APAA6QDiAM4AtACjAJcAiQCCAIQAhQCHAIgAigCMAJIAlgCeAKcAtADJANQA3wDnAOwA9AD7AP8A/QD1APAA6ADgAMsAsgChAJIAfgB4AHYAdQB2AHcAdgB4AHwAgACFAIsAlgCiAKsAvwDQANwA6ADuAPQA+wD/AP8A/AD0AOwA4QDMA LEApgCVAIMAdABsAGkAaQBpAGoAagBrAGwAbgBvAHUAeACIAJgAqQC7AMgA1gDiAOwA8gD+AP8A/AD2AOwA4gDQALYApgCUAIIAdQBsAGcAZgBjAGMAZABlAGYAZgBoAGkAbABuAHIAeQB+AIgAlACdAKkAvADHANYA4ADqAPIA/AD/AP8A/AD2APAA6QDhAM0AtwClAJQAggB4AG0AZwBjAEAAPQA7ADsAPgA/AEIARQBHAEoATwBUAFgAXQBgAGQAZwBqAG8AdgB9AIkAmQCqALsAygDXAOUA7wD5AP8A/wD8APgA8ADqAOAA0AC7AKgAmACHAH0AcABoAGMAPAA1AC8ALQAwADIAMwA2ADgAPgBDAEcASgBN...",
  Fenrir: "UklGRuQBAABXQVZFZm10IBAAAAABAAEARKwAAESsAAABAAgAZGF0YcQBAAD9//7/+v/5//j/+P/6//z//P/9//r/+f/5//r/+v/7//v/+/+AgIAAgIAAgIAAgIAAgIAAgIAAgAD//v/+/wD+AP4A/gD+AP8A/AD8APwA/AD7APsA+wD7APwA/AD+AP8A/wD+APwA+wD5APgA+QD6APwA/AD/AP8A/gD9APkA8gDxAPIA8wD0APMA9AD3APkA/QD+AP8A/wD+AP0A9wDtAOoA6gDpAOYA5QDoAOgA6gDuAPEA9gD7AP4A/QD3AOwA4ADfAN4A3QDcANoA2wDcAN0A3gDfAOEA5gDrAO8A9wD9AP8A/AD4AOoA2QC+AK8AswC0ALQAtAC0ALgAvwDHANgA5ADrAPQA/QD/APwA9gDrANsAvQCrAKAAoQCiAKIApACnAKkAsAC8AMQA0gDfAOoA8QD8AP8A/AD2AOoA3QDPALgAqQCcAJoAmACZAJgAmACaAJsAnQCkAKsAuwDKANYA4gDpAPAA+AD/AP8A/ADyAN4AwQCqAJkAjQCJAIsAjACNAI4AkQCWAJ0AqgC5AM8A2gDhAOgA8AD7AP8A/gD4APAA6QDeAM0AtgCnAJsAiQB9AHwAfQB9AH4AfwCEAIwAlgCiAKoAvgDSANsA5gDuAPYA/AD/AP4A+QDtAN0AzAC2AKgAlQCEAHYAcgByAHEAcQByAHEAdQB8AIgAmQCpALsA0wDfAOgA8AD6AP8A/QD2AOwA4gDRALQApgCWAIMAdABsAGgAZgBmAGgAaQBrAGwAcQB4AIUAkQCfAKoAuwDRAN0A6ADwAPkA/wD/APwA9gDtAOEA0QC4AKUAkwCDAHgAbABmAGEAYABgAGAAZgBoAGwAcAB3AH0AhgCSAJwAqgC+AMwA2ADgAOoA8AD7AP8A/wD8APY_A7ADgANEAuQClAJMAhAB4AG0AZgBhAD0AOgA5ADsAPABBAEQASwBSAFgAYwBoAG0AcgB2AHsAhQCOAJkAqgC+AMsA2gDhAOoA8QD8AP8A/AD3AOwA4QDRAMAArwCaAIcAfQBuAGUAZQA9ADgANAAxADMANwA/AEcATQBQAFYAWABfAGQAbwB3AH4AiwCbAKwAwwDOANkA5QDwAPwA/D9APY_A7ADgwDSAL0ArgCbAIkAfABuAGUAXgA9ADQALwApACkALgA0ADsARABLAFIaXABiAGgAbgBwAHYAfACJAJsArAC/AMwA2gDlAPAA/QD/AP8A/wD4APAA7ADiANEAwACuAJkAigB+AG0AYwA+AC8AJQAjACEAIgAjACYALgA2AD0ARwBN",
};


const App: React.FC = () => {
  const [text, setText] = useState<string>(INITIAL_ARABIC_TEXT);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [voice, setVoice] = useState<string>('Kore');

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const previewAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const previewBufferCache = useRef<Map<string, AudioBuffer>>(new Map());


  useEffect(() => {
    // @ts-ignore
    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
    
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  const stopPreview = useCallback(() => {
    if (previewAudioSourceRef.current) {
      previewAudioSourceRef.current.stop();
      previewAudioSourceRef.current.disconnect();
      previewAudioSourceRef.current = null;
    }
    setIsPreviewing(false);
  }, []);

  const stopPlayback = useCallback(() => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    setIsPlaying(false);
    stopPreview();
  }, [stopPreview]);
  
  const resetAudio = useCallback(() => {
    stopPlayback();
    audioBufferRef.current = null;
  }, [stopPlayback]);
  
  const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    resetAudio();
  };

  const playAudioBuffer = useCallback((buffer: AudioBuffer) => {
    if (!audioContextRef.current) return;

    stopPlayback();

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;
    source.connect(audioContextRef.current.destination);
    source.onended = () => {
      setIsPlaying(false);
      audioSourceRef.current = null;
    };
    source.start(0);
    audioSourceRef.current = source;
    setIsPlaying(true);
  }, [stopPlayback, playbackRate]);
  
  const handlePlayPause = async () => {
    stopPreview();
    if (!text.trim()) {
      setError("Text field cannot be empty.");
      return;
    }
    setError(null);

    if (isPlaying) {
      stopPlayback();
      return;
    }

    if (audioBufferRef.current) {
      playAudioBuffer(audioBufferRef.current);
      return;
    }

    setIsLoading(true);
    try {
      const base64Audio = await generateSpeech(text, voice);
      if (!audioContextRef.current) throw new Error("AudioContext not initialized");

      const audioBytes = decode(base64Audio);
      const audioBuffer = await decodeAudioData(audioBytes, audioContextRef.current, 24000, 1);
      
      audioBufferRef.current = audioBuffer;
      playAudioBuffer(audioBuffer);

    } catch (err) {
      console.error("Error generating or playing speech:", err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpeedChange = () => {
    stopPlayback();
    const currentIndex = PLAYBACK_RATES.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % PLAYBACK_RATES.length;
    setPlaybackRate(PLAYBACK_RATES[nextIndex]);
  };

  const handleVoiceChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    resetAudio();
    stopPreview();
    setVoice(event.target.value);
  };

  const handlePreviewVoice = async () => {
    if (isPreviewing) {
      stopPreview();
      return;
    }
    if (!audioContextRef.current) return;

    stopPlayback();
    setIsPreviewing(true);

    try {
      let buffer = previewBufferCache.current.get(voice);

      if (!buffer) {
        const base64Audio = VOICE_PREVIEWS[voice];
        if (!base64Audio) {
          throw new Error(`No preview available for voice: ${voice}`);
        }
        const audioBytes = decode(base64Audio);
        buffer = await decodeAudioData(audioBytes, audioContextRef.current, 24000, 1);
        previewBufferCache.current.set(voice, buffer);
      }

      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        setIsPreviewing(false);
        previewAudioSourceRef.current = null;
      };
      source.start(0);
      previewAudioSourceRef.current = source;
    } catch (err) {
      console.error("Error playing voice preview:", err);
      setError(err instanceof Error ? err.message : 'Could not play preview.');
      setIsPreviewing(false);
    }
  };


  const handleSampleClick = (sampleText: string) => {
    setText(sampleText);
    resetAudio();
  };

  const handleDownload = () => {
    if (!audioBufferRef.current) return;

    const wavData = encodeWAV(audioBufferRef.current);
    const blob = new Blob([wavData], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'gemini-tts-arabic.wav';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };


  return (
    <div className="bg-slate-900 text-slate-100 min-h-screen flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-cyan-400">
            Arabic Text-to-Speech
          </h1>
          <p className="text-slate-400 mt-2">
            Powered by Gemini 2.5 Flash TTS
          </p>
        </header>

        <main className="bg-slate-800/50 rounded-2xl shadow-2xl shadow-slate-950/50 ring-1 ring-slate-700 p-6 md:p-8">
          <div className="relative" dir="rtl">
            <textarea
              value={text}
              onChange={handleTextChange}
              className="w-full h-64 min-h-[150px] resize-y bg-slate-900/70 rounded-lg p-4 md:p-6 text-right leading-loose text-lg text-slate-300 font-serif focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="اكتب أو الصق النص العربي هنا..."
              aria-label="Arabic text input"
              disabled={isLoading}
            />
          </div>

          <div className="mt-6 text-center">
            <p className="text-slate-400 mb-3">أو جرّب إحدى هذه العينات:</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {SAMPLE_TEXTS.map((sample) => (
                <button
                  key={sample.label}
                  onClick={() => handleSampleClick(sample.text)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>


          <fieldset className="mt-8 border-t-2 border-slate-700 pt-4">
            <legend className="px-2 text-lg font-semibold text-cyan-400">Voice Settings</legend>
            <div className="mt-4 flex items-center justify-center gap-2">
              <label htmlFor="voice-select" className="mr-2 text-slate-300">Select Voice:</label>
              <div className="relative">
                <select
                  id="voice-select"
                  value={voice}
                  onChange={handleVoiceChange}
                  disabled={isLoading || isPlaying}
                  className="appearance-none w-48 bg-slate-700 border border-slate-600 text-slate-100 py-2 pl-3 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 disabled:opacity-50"
                  aria-label="Select voice"
                >
                  {VOICES.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
              </div>
              <button
                onClick={handlePreviewVoice}
                disabled={isLoading || isPlaying}
                className="w-10 h-10 rounded-full bg-slate-700 text-cyan-300 flex items-center justify-center shadow-md hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-opacity-50 transition-all duration-200 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
                aria-label={`Preview selected voice: ${voice}`}
              >
                <PreviewIcon isPreviewing={isPreviewing} />
              </button>
            </div>
          </fieldset>


          <div className="mt-8 flex items-center justify-center gap-4 md:gap-6">
            <button
              onClick={handlePlayPause}
              disabled={isLoading || !text.trim()}
              className="relative w-20 h-20 rounded-full bg-cyan-500 text-white flex items-center justify-center shadow-lg hover:bg-cyan-600 focus:outline-none focus:ring-4 focus:ring-cyan-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed transform hover:scale-105 active:scale-100"
              aria-label={isPlaying ? "Pause audio" : "Play audio"}
            >
              {isLoading ? <Spinner /> : <PlayButton isPlaying={isPlaying} />}
            </button>
            <button
              onClick={handleSpeedChange}
              disabled={isLoading}
              className="w-16 h-16 rounded-full bg-slate-700 text-cyan-300 flex items-center justify-center text-lg font-bold shadow-md hover:bg-slate-600 focus:outline-none focus:ring-4 focus:ring-slate-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
              aria-label={`Change playback speed. Current speed: ${playbackRate}x`}
            >
              <span>{playbackRate}x</span>
            </button>
            <button
              onClick={handleDownload}
              disabled={isLoading || !audioBufferRef.current}
              className="w-16 h-16 rounded-full bg-slate-700 text-cyan-300 flex items-center justify-center shadow-md hover:bg-slate-600 focus:outline-none focus:ring-4 focus:ring-slate-500 focus:ring-opacity-50 transition-all duration-300 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
              aria-label="Download generated audio"
            >
              <DownloadIcon />
            </button>
          </div>

          {error && (
            <div className="mt-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg text-center" role="alert">
              <p className="font-semibold">An Error Occurred</p>
              <p className="mt-1">{error}</p>
              <p className="mt-2 text-sm text-red-400">Please try generating the speech again.</p>
            </div>
          )}
        </main>
        
        <footer className="text-center mt-8 text-slate-500 text-sm">
          <p>An interactive demonstration of Google's advanced text-to-speech capabilities.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;