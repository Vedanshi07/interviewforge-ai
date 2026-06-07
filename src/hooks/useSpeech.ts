import { useState, useEffect, useRef } from "react";

interface UseSpeechReturn {
  isListening: boolean;
  transcript: string;
  speechSupported: boolean;
  synthesisSupported: boolean;
  startListening: (onResult: (text: string) => void) => void;
  stopListening: () => void;
  speakText: (text: string, onEnd?: () => void) => void;
  cancelSpeak: () => void;
  isSpeaking: boolean;
}

export function useSpeech(): UseSpeechReturn {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const [speechSupported, setSpeechSupported] = useState(false);
  const [synthesisSupported, setSynthesisSupported] = useState(false);

  useEffect(() => {
    // Check speech recognition
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";
      recognitionRef.current = rec;
    }

    // Check speech synthesis
    if (typeof window !== "undefined" && window.speechSynthesis) {
      setSynthesisSupported(true);
      synthRef.current = window.speechSynthesis;
    }

    return () => {
      // Cleanup on unmount
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const startListening = (onResult: (text: string) => void) => {
    if (!recognitionRef.current) return;

    // stop any ongoing speech synthesis so it doesn't feed back into the mic
    cancelSpeak();

    setTranscript("");
    setIsListening(true);

    recognitionRef.current.onresult = (event: any) => {
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        setTranscript((prev) => {
          const updated = (prev + " " + finalTranscript).trim();
          onResult(updated);
          return updated;
        });
      }
    };

    recognitionRef.current.onerror = (event: any) => {
      console.warn("Speech recognition error:", event.error);
      if (event.error === "no-speech") {
        // restart silently or do nothing
      } else {
        stopListening();
      }
    };

    recognitionRef.current.onend = () => {
      setIsListening(false);
    };

    try {
      recognitionRef.current.start();
    } catch (e) {
      console.warn("Failed to start speech recognition:", e);
    }
  };

  const stopListening = () => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch (e) {
      // already stopped
    }
    setIsListening(false);
  };

  const speakText = (text: string, onEnd?: () => void) => {
    if (!synthesisSupported || !synthRef.current) return;

    // stop active speech
    synthRef.current.cancel();

    // Clean text of markdown formatters for better TTS pronunciation
    const cleanText = text
      .replace(/[*_`#\-]/g, " ")
      .replace(/\[.*?\]\(.*?\)/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utteranceRef.current = utterance;

    // Try to find a premium English voice
    const voices = synthRef.current.getVoices();
    const englishVoice = voices.find(
      (v) =>
        (v.lang.startsWith("en-US") || v.lang.startsWith("en-GB")) &&
        v.name.includes("Google")
    ) || voices.find((v) => v.lang.startsWith("en-"));

    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    const handleEnd = () => {
      setIsSpeaking(false);
      if (onEnd) onEnd();
    };

    utterance.onend = handleEnd;
    utterance.onerror = (err) => {
      console.warn("TTS Error:", err);
      handleEnd();
    };

    synthRef.current.speak(utterance);
  };

  const cancelSpeak = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsSpeaking(false);
  };

  return {
    isListening,
    transcript,
    speechSupported,
    synthesisSupported,
    startListening,
    stopListening,
    speakText,
    cancelSpeak,
    isSpeaking,
  };
}
