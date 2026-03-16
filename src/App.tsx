import React, { useState, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { 
  BookOpen, 
  Sparkles, 
  User, 
  Calendar, 
  Palette, 
  Volume2, 
  Download, 
  RefreshCw,
  ArrowRight,
  Loader2,
  Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export default function App() {
  const [childName, setChildName] = useState('');
  const [age, setAge] = useState('');
  const [genre, setGenre] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [story, setStory] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const generateStory = async () => {
    if (!childName || !age || !genre) return;
    
    setIsGenerating(true);
    setStory(null);
    setImageUrl(null);

    try {
      // 1. Generate Story Text
      const storyPrompt = `Act as a professional children's book author and educator. Write a creative, engaging, and age-appropriate story for a ${age} year old child named ${childName}.
Theme of the story: ${genre}.
Requirements:
1. Characters: Introduce the main character ${childName} and at least two interesting supporting characters (creatures, friends, or talking objects).
2. Structure: The story should have a clear beginning, a middle with a small challenge to solve, and a happy, heartwarming ending.
3. Tone: Use a tone that is suitable for a ${age} year old—simple yet descriptive.
4. Moral Lesson: End the story with a clear, educational 'Moral of the Story' that teaches a value like honesty, kindness, or bravery.
5. Visual Descriptions: Briefly describe how the main characters look so they can be easily imagined.
Please write the story in a way that is fun to read aloud. Use Markdown for formatting (bolding names, headers for sections).`;

      const textResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: storyPrompt,
      });

      const generatedStory = textResponse.text || "Once upon a time, something went wrong with the magic. Please try again!";
      setStory(generatedStory);

      // 2. Generate Illustration
      const imagePrompt = `A whimsical, high-quality children's book illustration for a story about ${childName}, a ${age} year old. Genre: ${genre}. The scene should be magical, colorful, and heartwarming. Style: Soft watercolor and digital painting, like a modern classic children's book.`;
      
      const imageResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: imagePrompt }] },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
          }
        }
      });

      for (const part of imageResponse.candidates[0].content.parts) {
        if (part.inlineData) {
          setImageUrl(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }

    } catch (error) {
      console.error("Error generating story:", error);
      setStory("The magic wand is a bit tired. Let's try again in a moment!");
    } finally {
      setIsGenerating(false);
    }
  };

  const readAloud = async () => {
    if (!story || isReading) return;

    setIsReading(true);
    try {
      const ttsResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Read this children's story warmly and expressively: ${story}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, // Warm, friendly voice
            },
          },
        },
      });

      const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioBlob = await fetch(`data:audio/mpeg;base64,${base64Audio}`).then(res => res.blob());
        const audioUrl = URL.createObjectURL(audioBlob);
        
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.play();
          audioRef.current.onended = () => setIsReading(false);
        }
      }
    } catch (error) {
      console.error("Error with TTS:", error);
      setIsReading(false);
    }
  };

  const stopReading = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsReading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4 sm:px-6">
      <audio ref={audioRef} className="hidden" />
      
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <div className="inline-flex items-center justify-center p-3 bg-[#2e4a31] rounded-full mb-4 shadow-lg">
          <BookOpen className="text-white w-8 h-8" />
        </div>
        <h1 className="text-5xl font-display font-bold text-[#1a2e1c] mb-2 tracking-tight">TinyTales</h1>
        <p className="text-[#5c6e5e] font-serif text-xl italic">Where every child is the hero of their own story.</p>
      </motion.header>

      <main className="w-full max-w-4xl">
        <AnimatePresence mode="wait">
          {!story ? (
            <motion.div 
              key="form"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[32px] p-8 md:p-12 shadow-xl border border-[#e0d9c8]"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="flex items-center text-sm font-semibold uppercase tracking-wider text-[#5c6e5e] mb-2">
                      <User className="w-4 h-4 mr-2" /> Child's Name
                    </label>
                    <input 
                      type="text"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="e.g. Leo"
                      className="w-full bg-[#efeadf] border-2 border-transparent focus:border-[#2e4a31] rounded-2xl px-5 py-4 text-lg outline-none transition-all font-serif"
                    />
                  </div>

                  <div>
                    <label className="flex items-center text-sm font-semibold uppercase tracking-wider text-[#5c6e5e] mb-2">
                      <Calendar className="w-4 h-4 mr-2" /> Age
                    </label>
                    <input 
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full bg-[#efeadf] border-2 border-transparent focus:border-[#2e4a31] rounded-2xl px-5 py-4 text-lg outline-none transition-all font-serif"
                    />
                  </div>

                  <div>
                    <label className="flex items-center text-sm font-semibold uppercase tracking-wider text-[#5c6e5e] mb-2">
                      <Palette className="w-4 h-4 mr-2" /> Story Theme
                    </label>
                    <select 
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full bg-[#efeadf] border-2 border-transparent focus:border-[#2e4a31] rounded-2xl px-5 py-4 text-lg outline-none transition-all font-serif appearance-none"
                    >
                      <option value="">Select a theme...</option>
                      <option value="Space Adventure">Space Adventure</option>
                      <option value="Magical Forest">Magical Forest</option>
                      <option value="Underwater Kingdom">Underwater Kingdom</option>
                      <option value="Dinosaur World">Dinosaur World</option>
                      <option value="Superhero Mission">Superhero Mission</option>
                      <option value="Talking Animals">Talking Animals</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col justify-center items-center bg-[#f7f3e9] rounded-3xl p-8 border-2 border-dashed border-[#e0d9c8]">
                  <Sparkles className="w-16 h-16 text-[#d4c3a3] mb-4" />
                  <p className="text-center text-[#5c6e5e] font-serif italic mb-8">
                    Fill in the details to brew a magical story just for your little one!
                  </p>
                  <button
                    onClick={generateStory}
                    disabled={isGenerating || !childName || !age || !genre}
                    className={cn(
                      "w-full py-5 rounded-full font-semibold text-lg flex items-center justify-center transition-all shadow-lg",
                      isGenerating || !childName || !age || !genre
                        ? "bg-[#d1d1c1] text-white cursor-not-allowed"
                        : "bg-[#2e4a31] text-white hover:bg-[#1a2e1c] active:scale-95"
                    )}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                        Brewing Magic...
                      </>
                    ) : (
                      <>
                        Generate Story
                        <ArrowRight className="w-6 h-6 ml-2" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="story"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-[32px] overflow-hidden shadow-2xl border border-[#e0d9c8]"
            >
              {imageUrl && (
                <div className="w-full aspect-video relative overflow-hidden">
                  <img 
                    src={imageUrl} 
                    alt="Story Illustration" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>
              )}

              <div className="p-8 md:p-12">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                  <div className="flex items-center space-x-2">
                    <span className="bg-[#f7f3e9] text-[#2e4a31] px-4 py-1.5 rounded-full text-sm font-semibold uppercase tracking-wider">
                      {genre}
                    </span>
                    <span className="bg-[#f7f3e9] text-[#2e4a31] px-4 py-1.5 rounded-full text-sm font-semibold uppercase tracking-wider">
                      Age {age}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={isReading ? stopReading : readAloud}
                      className={cn(
                        "p-3 rounded-full transition-all shadow-md",
                        isReading ? "bg-[#ff4e00] text-white" : "bg-[#f7f3e9] text-[#2e4a31] hover:bg-[#d4c3a3]"
                      )}
                      title={isReading ? "Stop Reading" : "Read Aloud"}
                    >
                      <Volume2 className={cn("w-6 h-6", isReading && "animate-pulse")} />
                    </button>
                    <button 
                      onClick={() => setStory(null)}
                      className="p-3 bg-[#f7f3e9] text-[#2e4a31] rounded-full hover:bg-[#d4c3a3] transition-all shadow-md"
                      title="New Story"
                    >
                      <RefreshCw className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="markdown-body prose prose-stone max-w-none">
                  <ReactMarkdown>{story}</ReactMarkdown>
                </div>

                <div className="mt-12 pt-8 border-t border-[#e0d9c8] flex items-center justify-center">
                  <div className="flex items-center text-[#5c6e5e] font-serif italic">
                    <Heart className="w-5 h-5 text-[#ff4e00] mr-2 fill-current" />
                    Made with love for {childName}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-12 text-[#5c6e5e] text-sm font-serif">
        &copy; 2026 TinyTales &bull; Magical Stories for Little Dreamers
      </footer>
    </div>
  );
}
