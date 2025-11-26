import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import StepCard from './components/StepCard';
import Gallery from './components/Gallery';
import { GridType, SlicingResult, GRID_OPTIONS, AIAnalysisResult } from './types';
import { sliceImage, downloadSlice } from './services/imageService';
import { analyzeImageForSlicing, generateAiVideo } from './services/geminiService';
import { Sparkles, Upload, Download, Grid as GridIcon, ArrowRight, RotateCcw, Check, PlayCircle, Loader2, Video, CheckCircle2 } from 'lucide-react';

const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2>(1);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [selectedGrid, setSelectedGrid] = useState<GridType>('3x3');
  const [slices, setSlices] = useState<string[]>([]);
  
  // Selection State
  const [selectedSliceIndices, setSelectedSliceIndices] = useState<Set<number>>(new Set());

  const [history, setHistory] = useState<SlicingResult[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<AIAnalysisResult | null>(null);
  
  // Video Generation State
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setUploadedImage(result);
        setStep(2);
        setSlices([]);
        setAiSuggestion(null);
        setSelectedSliceIndices(new Set());
        setGeneratedVideoUrl(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAIAnalyze = async () => {
    if (!uploadedImage) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeImageForSlicing(uploadedImage);
      setAiSuggestion(result);
      setSelectedGrid(result.recommendedGrid);
    } catch (e) {
      console.error(e);
      alert("AI Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateSlices = async () => {
    if (!uploadedImage) return;
    try {
      const resultSlices = await sliceImage(uploadedImage, selectedGrid);
      setSlices(resultSlices);
      // Auto-select all by default for convenience
      setSelectedSliceIndices(new Set(resultSlices.map((_, i) => i)));
      
      const newItem: SlicingResult = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        originalImage: uploadedImage,
        gridType: selectedGrid,
        slices: resultSlices,
      };
      setHistory(prev => [newItem, ...prev]);
    } catch (error) {
      console.error(error);
    }
  };

  const handleGenerateVideo = async () => {
    if (!uploadedImage) return;

    // Check for API Key selection (Required for Veo)
    const aiStudio = (window as any).aistudio;
    if (aiStudio) {
        const hasKey = await aiStudio.hasSelectedApiKey();
        if (!hasKey) {
            try {
                await aiStudio.openSelectKey();
            } catch (e) {
                console.log("Key selection cancelled or failed");
                return;
            }
        }
    }

    setIsGeneratingVideo(true);
    setGeneratedVideoUrl(null);
    try {
        // Veo generation takes time
        const videoUrl = await generateAiVideo(uploadedImage);
        setGeneratedVideoUrl(videoUrl);
    } catch (error) {
        console.error("Video generation failed:", error);
        alert("生成动图失败，请检查网络或 API 配额。");
    } finally {
        setIsGeneratingVideo(false);
    }
  };

  const restoreHistory = (item: SlicingResult) => {
    setUploadedImage(item.originalImage);
    setSelectedGrid(item.gridType);
    setSlices(item.slices);
    setSelectedSliceIndices(new Set(item.slices.map((_, i) => i)));
    setStep(2);
    setGeneratedVideoUrl(null);
  };

  const toggleSelect = (index: number) => {
    const newSelection = new Set(selectedSliceIndices);
    if (newSelection.has(index)) {
        newSelection.delete(index);
    } else {
        newSelection.add(index);
    }
    setSelectedSliceIndices(newSelection);
  };

  const toggleSelectAll = () => {
    if (selectedSliceIndices.size === slices.length) {
        setSelectedSliceIndices(new Set());
    } else {
        setSelectedSliceIndices(new Set(slices.map((_, i) => i)));
    }
  };

  const handleDownloadSelected = () => {
    if (selectedSliceIndices.size === 0) return;
    const indices = Array.from(selectedSliceIndices) as number[];
    indices.sort((a, b) => a - b).forEach(index => {
        downloadSlice(slices[index], index);
    });
  };

  const getGridPreviewStyle = () => {
    const option = GRID_OPTIONS.find(g => g.type === selectedGrid);
    if (!option) return {};
    return {
      gridTemplateColumns: `repeat(${option.cols}, 1fr)`,
      gridTemplateRows: `repeat(${option.rows}, 1fr)`,
    };
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-6xl bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-2xl p-6 sm:p-8 flex flex-col min-h-[85vh] border border-white">
        
        {/* Header / Title */}
        <div className="mb-6 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <span className="bg-gradient-to-r from-primary to-secondary text-transparent bg-clip-text">AI 智能切图</span>
            </h1>
            <div className="flex gap-2">
                <div className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full border border-gray-200">
                    Gemini 2.5 Flash
                </div>
                 <div className="text-xs text-white bg-black px-3 py-1 rounded-full">
                    Veo Video
                </div>
            </div>
        </div>

        {/* Top Cards Section */}
        <div className="flex justify-between items-center gap-4 mb-8 h-40 relative perspective-1000">
          <StepCard
            step={1}
            title="选择照片"
            subtitle="上传高清原图"
            isActive={step === 1}
            onClick={() => setStep(1)}
            imageSrc={uploadedImage || undefined}
          />
          <StepCard
            step={2}
            title="智能切割"
            subtitle="AI 布局与生成"
            isActive={step === 2}
            onClick={() => uploadedImage && setStep(2)}
            disabled={!uploadedImage}
            imageSrc={step === 2 && uploadedImage ? uploadedImage : undefined}
          />
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col bg-gray-50 rounded-2xl border border-gray-100 p-6 relative overflow-hidden transition-all duration-300">
          
          {/* STEP 1: UPLOAD */}
          {step === 1 && (
            <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl hover:border-primary hover:bg-primary/5 transition-all group cursor-pointer"
                 onClick={() => fileInputRef.current?.click()}>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden"
              />
              <div className="w-20 h-20 bg-white rounded-full shadow-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-primary" />
              </div>
              <p className="text-xl font-medium text-gray-600">点击上传图片</p>
              <p className="text-sm text-gray-400 mt-2">支持 JPG, PNG 高清图片</p>
            </div>
          )}

          {/* STEP 2: OPERATION */}
          {step === 2 && uploadedImage && (
            <div className="flex flex-col lg:flex-row gap-8 h-full">
              
              {/* Left: Preview & Grid Selection */}
              <div className="flex-1 flex flex-col gap-4">
                 
                 {/* Toolbar */}
                 <div className="flex flex-wrap gap-2 mb-2">
                    {GRID_OPTIONS.map((opt) => (
                        <button
                            key={opt.type}
                            onClick={() => setSelectedGrid(opt.type)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                                selectedGrid === opt.type 
                                ? 'bg-gray-900 text-white border-gray-900' 
                                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                    
                    <button
                        onClick={handleAIAnalyze}
                        disabled={isAnalyzing}
                        className="ml-auto flex items-center gap-1 px-4 py-1.5 bg-gradient-to-r from-primary to-secondary text-white text-xs font-bold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md"
                    >
                        {isAnalyzing ? (
                            <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Sparkles className="w-3 h-3" />
                        )}
                        {isAnalyzing ? '分析中...' : 'AI 推荐布局'}
                    </button>
                 </div>

                 {/* AI Message Bubble */}
                 {aiSuggestion && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 flex items-start gap-3 animate-pulse-once text-sm text-indigo-800">
                        <Sparkles className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <div>
                            <span className="font-bold">AI 建议: </span>
                            {aiSuggestion.reason}
                        </div>
                    </div>
                 )}

                 {/* Image Preview with Grid Overlay */}
                 <div className="relative w-full rounded-xl overflow-hidden shadow-inner bg-gray-200 group flex items-center justify-center min-h-[300px]">
                    <img src={uploadedImage} alt="Original" className="max-h-[400px] w-auto object-contain" />
                    
                    {/* Grid Overlay */}
                    <div 
                        className="absolute inset-0 pointer-events-none grid"
                        style={{
                           ...getGridPreviewStyle(),
                           width: '100%',
                           height: '100%'
                        }}
                    >
                        {Array.from({ length: GRID_OPTIONS.find(g => g.type === selectedGrid)?.rows! * GRID_OPTIONS.find(g => g.type === selectedGrid)?.cols! }).map((_, i) => (
                            <div key={i} className="border border-white/50 bg-white/10 backdrop-blur-[1px]"></div>
                        ))}
                    </div>
                 </div>

                 <div className="flex gap-3 mt-auto">
                    <button
                        onClick={generateSlices}
                        className="flex-1 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors flex items-center justify-center gap-2 shadow-lg"
                    >
                        <GridIcon className="w-4 h-4" />
                        生成切片
                    </button>
                    
                    <button
                        onClick={handleGenerateVideo}
                        disabled={isGeneratingVideo}
                        className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-xl font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
                    >
                        {isGeneratingVideo ? <Loader2 className="w-4 h-4 animate-spin"/> : <Video className="w-4 h-4" />}
                        {isGeneratingVideo ? '生成中 (Veo)...' : '生成 AI 动图'}
                    </button>
                 </div>
                 
                 {/* Veo Link Note */}
                 <div className="text-[10px] text-gray-400 text-center px-2">
                    * 生成动图使用 Veo 模型，需要消耗付费 API 额度。
                 </div>
              </div>

              {/* Right: Results Area */}
              <div className="lg:w-1/3 border-l border-gray-200 lg:pl-6 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-800">生成结果</h3>
                    <div className="flex items-center gap-2">
                        {slices.length > 0 && (
                             <button 
                                onClick={toggleSelectAll}
                                className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-600 transition-colors"
                             >
                                {selectedSliceIndices.size === slices.length ? '取消全选' : '全选'}
                             </button>
                        )}
                        <span className="text-xs text-gray-400">{slices.length > 0 ? `${selectedSliceIndices.size}/${slices.length} 选定` : ''}</span>
                    </div>
                </div>

                {slices.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-300 border-2 border-dashed border-gray-200 rounded-xl">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                            <ArrowRight className="w-5 h-5 text-gray-400" />
                        </div>
                        <p className="text-sm">点击左侧生成切片</p>
                    </div>
                ) : (
                    <div className="flex-1 overflow-y-auto gallery-scroll pr-1 flex flex-col gap-6">
                        
                        {/* Video Result Section if available */}
                        {generatedVideoUrl && (
                            <div className="bg-black rounded-xl overflow-hidden shadow-lg relative group">
                                <video 
                                    src={generatedVideoUrl} 
                                    autoPlay 
                                    loop 
                                    muted 
                                    playsInline 
                                    className="w-full aspect-square object-cover" 
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-white text-xs font-bold flex items-center gap-1">
                                            <Sparkles className="w-3 h-3 text-yellow-400" /> AI 动图
                                        </span>
                                        <a 
                                            href={generatedVideoUrl} 
                                            download="ai_generated_video.mp4"
                                            className="p-2 bg-white/20 hover:bg-white/40 backdrop-blur-md rounded-full text-white transition-colors"
                                        >
                                            <Download className="w-4 h-4" />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Loading State for Video */}
                        {isGeneratingVideo && (
                            <div className="w-full aspect-video bg-gray-100 rounded-xl flex flex-col items-center justify-center text-gray-400 border border-gray-200 animate-pulse">
                                <Loader2 className="w-8 h-8 animate-spin mb-2 text-primary" />
                                <span className="text-xs">Veo 正在渲染视频，请稍候...</span>
                            </div>
                        )}

                        {/* Slices Grid */}
                        <div className={`grid gap-2 ${
                            selectedGrid === '4x4' ? 'grid-cols-4' :
                            selectedGrid === '3x3' ? 'grid-cols-3' : 
                            selectedGrid === '2x2' ? 'grid-cols-2' : 
                            selectedGrid === '3x1' ? 'grid-cols-3' : 
                            selectedGrid === '2x1' ? 'grid-cols-2' : 'grid-cols-1'
                        }`}>
                            {slices.map((slice, idx) => {
                                const isSelected = selectedSliceIndices.has(idx);
                                return (
                                    <div 
                                        key={idx} 
                                        onClick={() => toggleSelect(idx)}
                                        className={`relative group aspect-square rounded-lg overflow-hidden border cursor-pointer transition-all ${
                                            isSelected ? 'ring-2 ring-primary border-primary' : 'border-gray-200 hover:border-primary/50'
                                        }`}
                                    >
                                        <img src={slice} className="w-full h-full object-cover" />
                                        
                                        {/* Selection Checkbox Overlay */}
                                        <div className={`absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                                            isSelected ? 'bg-primary text-white' : 'bg-black/30 text-transparent group-hover:bg-black/50 group-hover:text-white/50'
                                        }`}>
                                            <Check className="w-3 h-3" strokeWidth={3} />
                                        </div>

                                        <div className="absolute top-1 left-1 bg-black/30 text-white text-[10px] px-1.5 rounded backdrop-blur-sm">
                                            {idx + 1}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        
                        <div className="mt-auto p-4 bg-green-50 rounded-xl border border-green-100 text-center sticky bottom-0 z-10 shadow-sm">
                            <p className="text-green-800 text-sm font-medium mb-2">
                                已选择 {selectedSliceIndices.size} 张图片
                            </p>
                            <button 
                                onClick={handleDownloadSelected}
                                disabled={selectedSliceIndices.size === 0}
                                className="w-full py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Download className="w-3 h-3" />
                                下载选中 ({selectedSliceIndices.size})
                            </button>
                        </div>
                    </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Gallery */}
        <Gallery history={history} onSelect={restoreHistory} />
        
      </div>
    </div>
  );
};

export default App;