



import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import ImageUploader from './components/PolaroidUploader';
import EnhancedThumbnailCard from './components/EnhancedThumbnailCard';
import ProgressIndicator from './components/ProgressIndicator';
import { ArrowRight, Clapperboard, LockKeyhole, Sparkles } from 'lucide-react';
import JSZip from 'jszip';
import { createThumbnailAlbumPage } from './lib/albumUtils';
import { copyTextToClipboard, isClipboardSupported } from './lib/clipboardUtils';
import { generateShareLink } from './lib/shareLink';
import { downscaleImage } from './lib/imageUtils';
import { generateLocalThumbnail } from './services/localThumbnailService';
import toast, { Toaster } from 'react-hot-toast';


interface Thumbnail {
    id: number;
    title: string;
    aspectRatio: '16:9' | '9:16';
    status: 'pending' | 'done' | 'error';
    url?: string;
    error?: string;
}

const primaryButtonClasses = "inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-[#252438] px-7 py-4 text-base font-bold text-white shadow-[0_12px_28px_rgba(37,36,56,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#35334d] hover:shadow-[0_16px_34px_rgba(37,36,56,0.24)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0";
const secondaryButtonClasses = "inline-flex min-h-12 items-center justify-center rounded-xl border border-[#e5e3eb] bg-white px-5 py-3 text-sm font-semibold text-[#393747] shadow-sm transition hover:border-violet-200 hover:bg-violet-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-200";
const questionnaireOptionClasses = "min-h-11 rounded-xl border border-[#e9e7ee] bg-white px-4 py-2.5 text-sm font-semibold text-[#575563] transition-all duration-200 hover:border-violet-200 hover:bg-violet-50 hover:text-[#5c4bc7] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-200";
const questionnaireSelectedOptionClasses = "border-[#7764e8] bg-[#f1efff] text-[#5545c1] shadow-[inset_0_0_0_1px_rgba(119,100,232,0.12)]";

const videoTypeOptions = ["Tutorial", "Vlog", "Gaming", "Review", "Unboxing"];
const styleMoodOptions = ["Bold", "Minimalist", "Dramatic", "Fun", "Vintage"];
const placementOptions = ["Left", "Center", "Right"];


function App() {
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const [videoType, setVideoType] = useState('');
    const [styleMood, setStyleMood] = useState('');
    const [photoPlacement, setPhotoPlacement] = useState('');
    const [thumbnails, setThumbnails] = useState<Thumbnail[]>([]);
    const [appState, setAppState] = useState<'idle' | 'generating' | 'results-shown'>('idle');
    const [isGeneratingAlbum, setIsGeneratingAlbum] = useState(false);
    const [prompt, setPrompt] = useState<string>('');
    const [generationProgress, setGenerationProgress] = useState({ current: 0, total: 0 });
    const [batchInfo, setBatchInfo] = useState<{
        currentBatch: number;
        totalBatches: number;
        batchSize: number;
    } | null>(null);
    const [clipboardSupported, setClipboardSupported] = useState(false);

    
    useEffect(() => {
        setClipboardSupported(isClipboardSupported());
    }, []);

    const handleImageUpload = async (file: File) => {
        try {
            setUploadedImage(await downscaleImage(file));
            setThumbnails([]); 
            toast.success('Image uploaded successfully!');
        } catch {
            toast.error('Could not read that image. Please try a different file.');
        }
    };

    const generateOne = async (thumbnail: Thumbnail): Promise<boolean> => {
        if (!uploadedImage) return false;
        try {
            const imageUrl = await generateLocalThumbnail(uploadedImage, {
                videoType,
                styleMood,
                photoPlacement,
                prompt: prompt.trim() || 'Create an eye-catching, professional video thumbnail'
            }, thumbnail.aspectRatio);
            setThumbnails(current => current.map(item =>
                item.id === thumbnail.id ? { ...item, status: 'done', url: imageUrl, error: undefined } : item
            ));
            return true;
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Local image generation failed';
            setThumbnails(current => current.map(item =>
                item.id === thumbnail.id ? { ...item, status: 'error', error: message } : item
            ));
            console.error(`Thumbnail ${thumbnail.id} failed:`, error);
            return false;
        }
    };

    const handleGenerateClick = async () => {
        if (!uploadedImage || !videoType || !styleMood || !photoPlacement) {
            toast.error('Please upload a photo and fill in all fields first');
            return;
        }

        const variants: Thumbnail[] = [
            { id: 1, title: 'Landscape 1', aspectRatio: '16:9', status: 'pending' },
            { id: 2, title: 'Landscape 2', aspectRatio: '16:9', status: 'pending' },
            { id: 3, title: 'Landscape 3', aspectRatio: '16:9', status: 'pending' },
            { id: 4, title: 'Portrait 1', aspectRatio: '9:16', status: 'pending' },
            { id: 5, title: 'Portrait 2', aspectRatio: '9:16', status: 'pending' },
            { id: 6, title: 'Portrait 3', aspectRatio: '9:16', status: 'pending' },
        ];
        setThumbnails(variants);
        setAppState('generating');
        setGenerationProgress({ current: 0, total: variants.length });
        setBatchInfo(null);

        let completed = 0;
        let succeeded = 0;
        for (const thumbnail of variants) {
            if (await generateOne(thumbnail)) succeeded++;
            completed++;
            setGenerationProgress({ current: completed, total: variants.length });
        }

        setAppState('results-shown');
        if (succeeded === variants.length) {
            toast.success('All 6 thumbnails generated on your PC');
        } else {
            toast.error(`Generated ${succeeded} of 6 thumbnails. Failed images are shown below.`);
        }
    };

    const handleRegenerateThumbnail = async (thumbnailId: number) => {
        const thumbnail = thumbnails.find(item => item.id === thumbnailId);
        if (!thumbnail || !uploadedImage) return;
        setThumbnails(current => current.map(item =>
            item.id === thumbnailId ? { ...item, status: 'pending', error: undefined } : item
        ));
        setAppState('generating');
        setGenerationProgress({ current: 0, total: 1 });
        const succeeded = await generateOne({ ...thumbnail, status: 'pending', error: undefined });
        setGenerationProgress({ current: 1, total: 1 });
        setAppState('results-shown');
        if (succeeded) toast.success(`${thumbnail.title} regenerated`);
        else toast.error(`Could not regenerate ${thumbnail.title}`);
    };

    const handleReset = () => {
        setUploadedImage(null);
        setThumbnails([]);
        setVideoType('');
        setStyleMood('');
        setPhotoPlacement('');
        setPrompt('');
        setAppState('idle');
        setGenerationProgress({ current: 0, total: 0 });
        setBatchInfo(null);
        toast.success('Reset complete! Ready to create new thumbnails.');
    };

    const handleDownloadAll = async () => {
        const zip = new JSZip();
        const successfulThumbs = thumbnails.filter(t => t.status === 'done' && t.url);

        if (successfulThumbs.length === 0) {
            toast.error("No images have been generated successfully to download.");
            return;
        }

        const loadingToast = toast.loading('Preparing ZIP file...');

        try {
            for (const thumb of successfulThumbs) {
                
                const img = new Image();
                img.crossOrigin = 'Anonymous';

                
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                
                if (thumb.aspectRatio === '16:9') {
                    canvas.width = 1280;  
                    canvas.height = 720;   
                } else { 
                    canvas.width = 720;    
                    canvas.height = 1280;   
                }

                
                await new Promise<void>((resolve, reject) => {
                    img.onload = () => {
                        try {
                            
                            ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
                            resolve();
                        } catch (error) {
                            reject(error);
                        }
                    };
                    img.onerror = () => reject(new Error('Failed to load image'));
                    img.src = thumb.url!;
                });

                
                const blob = await new Promise<Blob>((resolve, reject) => {
                    canvas.toBlob((blob) => {
                        if (blob) {
                            resolve(blob);
                        } else {
                            reject(new Error('Canvas to Blob conversion failed'));
                        }
                    }, 'image/jpeg', 0.95); 
                });

                
                zip.file(`thumbnail-${thumb.id}-${thumb.aspectRatio}.jpg`, blob, { binary: true });
            }

            const content = await zip.generateAsync({ type: "blob" });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = "ai-thumbnails.zip";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);

            toast.dismiss(loadingToast);
            toast.success('ZIP file downloaded successfully!');
        } catch (error) {
            toast.dismiss(loadingToast);
            toast.error('Failed to create ZIP file. Please try again.');
            console.error('ZIP creation failed:', error);
        }
    };

    const handleDownloadAlbum = async () => {
        const successfulThumbs = thumbnails.filter(t => t.status === 'done' && t.url);

        if (successfulThumbs.length === 0) {
            toast.error("No successfully generated images to create an album from.");
            return;
        }

        setIsGeneratingAlbum(true);
        const loadingToast = toast.loading('Creating album page...');

        try {
            const albumImageData = successfulThumbs.map(thumb => ({
                url: thumb.url!,
                aspectRatio: thumb.aspectRatio,
                title: thumb.title,
            }));

            const albumDataUrl = await createThumbnailAlbumPage(albumImageData);

            const link = document.createElement('a');
            link.href = albumDataUrl;
            link.download = 'ai-thumbnail-album.jpg';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            toast.dismiss(loadingToast);
            toast.success('Album page downloaded successfully!');
        } catch (error) {
            toast.dismiss(loadingToast);
            toast.error("Failed to create album page. Please try again.");
            console.error("Failed to create or download album page:", error);
        } finally {
            setIsGeneratingAlbum(false);
        }
    };


    const renderIdleState = () => (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full"
        >
            <section className="overflow-hidden rounded-[28px] border border-[#e9e7ed] bg-white shadow-[0_24px_70px_rgba(42,38,64,0.08)]">
                <div className="grid lg:grid-cols-[0.92fr_1.08fr]">
                    <div className="border-b border-[#efedf2] bg-[#fbfaff] p-5 sm:p-8 lg:border-b-0 lg:border-r">
                        <div className="mb-5 flex items-center justify-between gap-3">
                            <div>
                                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#817f8d]">Step 01</span>
                                <h2 className="mt-1 text-lg font-bold text-[#282736]">Add your photo</h2>
                            </div>
                            <span className="rounded-full border border-[#e9e5ff] bg-white px-3 py-1.5 text-xs font-semibold text-[#6557bf]">Your face, your style</span>
                        </div>
                        <ImageUploader uploadedImage={uploadedImage} onImageUpload={handleImageUpload} />
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-white px-3.5 py-3 text-xs leading-relaxed text-[#777583]">
                            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#7464d6]" />
                            <span>Your photo stays on this device and is used only to create your thumbnails.</span>
                        </div>
                    </div>

                    <div className="p-5 sm:p-8 lg:p-9">
                        <div className="mb-7">
                            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#817f8d]">Step 02</span>
                            <h2 className="mt-1 text-lg font-bold text-[#282736]">Make it yours</h2>
                            <p className="mt-1 text-sm text-[#858390]">Pick a direction. We’ll take it from there.</p>
                        </div>

                        <div className="space-y-6">
                            <fieldset>
                                <legend className="mb-2.5 text-sm font-semibold text-[#454351]">What’s your video about?</legend>
                                <div className="flex flex-wrap gap-2">
                                    {videoTypeOptions.map(opt => (
                                        <button key={opt} type="button" aria-pressed={videoType === opt} onClick={() => setVideoType(opt)} className={`${questionnaireOptionClasses} ${videoType === opt ? questionnaireSelectedOptionClasses : ''}`}>{opt}</button>
                                    ))}
                                </div>
                            </fieldset>

                            <fieldset>
                                <legend className="mb-2.5 text-sm font-semibold text-[#454351]">Choose a mood</legend>
                                <div className="flex flex-wrap gap-2">
                                    {styleMoodOptions.map(opt => (
                                        <button key={opt} type="button" aria-pressed={styleMood === opt} onClick={() => setStyleMood(opt)} className={`${questionnaireOptionClasses} ${styleMood === opt ? questionnaireSelectedOptionClasses : ''}`}>{opt}</button>
                                    ))}
                                </div>
                            </fieldset>

                            <fieldset>
                                <legend className="mb-2.5 text-sm font-semibold text-[#454351]">Where should you appear?</legend>
                                <div className="grid grid-cols-3 gap-2">
                                    {placementOptions.map(opt => (
                                        <button key={opt} type="button" aria-pressed={photoPlacement === opt} onClick={() => setPhotoPlacement(opt)} className={`${questionnaireOptionClasses} ${photoPlacement === opt ? questionnaireSelectedOptionClasses : ''}`}>{opt}</button>
                                    ))}
                                </div>
                            </fieldset>

                            <div>
                                <label htmlFor="thumbnail-prompt" className="mb-2.5 block text-sm font-semibold text-[#454351]">Describe your idea <span className="font-normal text-[#9b99a4]">(optional details)</span></label>
                                <textarea
                                    id="thumbnail-prompt"
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="Neon lights, dramatic shadows, big “WOW” energy…"
                                    maxLength={1000}
                                    rows={3}
                                    className="w-full resize-y rounded-xl border border-[#e9e7ee] bg-[#fdfdfe] px-4 py-3 text-sm leading-relaxed text-[#333240] outline-none transition placeholder:text-[#aaa8b2] focus:border-[#9b8cf0] focus:ring-4 focus:ring-violet-100"
                                />
                                <div className="mt-1.5 flex justify-end text-xs text-[#aaa8b2]">{prompt.length}/1000</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col items-stretch justify-between gap-5 border-t border-[#efedf2] bg-white px-5 py-5 sm:flex-row sm:items-center sm:px-8">
                    <div className="flex items-center gap-3 text-sm text-[#7b7987]">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f2efff] text-[#6758cf]"><Clapperboard className="h-4 w-4" /></span>
                        <span><strong className="text-[#343240]">6 unique concepts</strong><br /><span className="text-xs">3 landscape · 3 portrait · made on your PC</span></span>
                    </div>
                    <button
                        onClick={handleGenerateClick}
                        disabled={!uploadedImage || !videoType || !styleMood || !photoPlacement || appState === 'generating'}
                        className={`${primaryButtonClasses} group w-full sm:w-auto`}
                    >
                        <Sparkles className="h-5 w-5 text-[#c7baff]" />
                        Generate my thumbnails
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </button>
                </div>
            </section>
            <p className="mt-5 text-center text-xs text-[#9997a2]">Runs locally on your PC. Images appear here one at a time; CPU generation can take a while.</p>
        </motion.div>
    );

    const renderGeneratingState = () => (
        <div className="w-full flex flex-col items-center justify-center gap-8 p-4">
            <ProgressIndicator
                current={generationProgress.current}
                total={generationProgress.total}
                batchInfo={batchInfo}
                message={`Generating locally — ${generationProgress.current} of ${generationProgress.total} complete. The first run may download model files.`}
            />

            
            <div className="w-full max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {thumbnails.map(thumb => (
                        <EnhancedThumbnailCard
                            key={thumb.id}
                            id={thumb.id}
                            title={thumb.title}
                            aspectRatio={thumb.aspectRatio}
                            status={thumb.status}
                            imageUrl={thumb.url}
                            error={thumb.error}
                            onRegenerate={handleRegenerateThumbnail}
                            userChoices={{ videoType, styleMood, photoPlacement, prompt }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );

    const renderResultsState = () => {
        const landscapeThumbs = thumbnails.filter(t => t.aspectRatio === '16:9');
        const portraitThumbs = thumbnails.filter(t => t.aspectRatio === '9:16');
        const successfulThumbs = thumbnails.filter(t => t.status === 'done');

        return (
            <div className="w-full mx-auto flex flex-col items-center gap-8 mt-4 px-4">
                
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center"
                >
                    <h2 className="mb-2 text-2xl font-bold text-[#6758cf]">
                        Generation Complete!
                    </h2>
                    <p className="text-[#858390]">
                        Successfully generated {successfulThumbs.length} of {thumbnails.length} thumbnails
                    </p>
                </motion.div>

                
                <section className="w-full">
                    <h2 className="mb-6 text-center text-2xl font-bold text-[#343240]">Landscape <span className="text-sm font-medium text-[#92909c]">(16:9)</span></h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {landscapeThumbs.map(thumb => (
                            <EnhancedThumbnailCard
                                key={thumb.id}
                                id={thumb.id}
                                title={thumb.title}
                                aspectRatio={thumb.aspectRatio}
                                status={thumb.status}
                                imageUrl={thumb.url}
                                error={thumb.error}
                                onRegenerate={handleRegenerateThumbnail}
                                userChoices={{ videoType, styleMood, photoPlacement, prompt }}
                            />
                        ))}
                    </div>
                </section>

                 
                 <section className="w-full">
                    <h2 className="mb-6 text-center text-2xl font-bold text-[#343240]">Portrait <span className="text-sm font-medium text-[#92909c]">(9:16)</span></h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                        {portraitThumbs.map(thumb => (
                            <EnhancedThumbnailCard
                                key={thumb.id}
                                id={thumb.id}
                                title={thumb.title}
                                aspectRatio={thumb.aspectRatio}
                                status={thumb.status}
                                imageUrl={thumb.url}
                                error={thumb.error}
                                onRegenerate={handleRegenerateThumbnail}
                                userChoices={{ videoType, styleMood, photoPlacement, prompt }}
                            />
                        ))}
                    </div>
                </section>

                <div className="h-20 flex flex-wrap items-center justify-center gap-6 mt-8">
                   <button onClick={handleReset} className={secondaryButtonClasses}>
                       Start Over
                   </button>
                   {successfulThumbs.length > 0 && (
                       <>
                           <button onClick={handleDownloadAll} className={primaryButtonClasses}>
                               Download All as ZIP
                           </button>
                           <button
                                onClick={handleDownloadAlbum}
                                className={primaryButtonClasses}
                                disabled={isGeneratingAlbum}
                           >
                               {isGeneratingAlbum ? 'Creating...' : 'Download Album Page'}
                           </button>
                       </>
                   )}
               </div>
            </div>
        );
    };

    
    return (
        <main className="studio-background relative min-h-screen w-full overflow-hidden px-4 pb-16 pt-5 text-[#252438] sm:px-8 sm:pt-7">
            <div className="pointer-events-none absolute -left-40 top-28 h-80 w-80 rounded-full bg-[#ded9ff]/45 blur-3xl" />
            <div className="pointer-events-none absolute -right-36 top-[30rem] h-96 w-96 rounded-full bg-[#ffe6df]/55 blur-3xl" />
            <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col">
                <header className="mb-12 flex items-center justify-between sm:mb-16">
                    <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#252438] text-white shadow-lg shadow-[#252438]/15">
                            <Sparkles className="h-5 w-5 text-[#d3c8ff]" />
                        </span>
                        <div>
                            <p className="text-sm font-extrabold tracking-tight text-[#282736]"><span className="text-[#7565dc]">AI</span> Thumbnail</p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a19eaa]">Generator</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3.5 py-2 text-[11px] font-semibold text-[#777583] shadow-sm backdrop-blur">
                        <span className="h-2 w-2 rounded-full bg-[#51b886] shadow-[0_0_0_3px_rgba(81,184,134,0.12)]" />
                        100% local & private
                    </div>
                </header>

                <div className="mb-8 max-w-3xl sm:mb-10">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e7e2ff] bg-white/80 px-3.5 py-1.5 text-xs font-bold text-[#6859c8] shadow-sm">
                        <Sparkles className="h-3.5 w-3.5" />
                        YOUR PERSONAL CREATIVE STUDIO
                    </div>
                    <h1 className="text-[clamp(2.5rem,6vw,4.6rem)] font-extrabold leading-[1.04] tracking-[-0.055em] text-[#252438]">
                        Create eye-catching<br className="hidden sm:block" /> <span className="studio-gradient-text">thumbnails that stop the scroll.</span>
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-[#777583] sm:text-lg">
                        Turn one photo and one idea into six custom thumbnails, generated right here on your PC.
                    </p>
                </div>

                {appState === 'idle' && renderIdleState()}
                {appState === 'generating' && renderGeneratingState()}
                {appState === 'results-shown' && renderResultsState()}
            </div>

            
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: '#252438',
                        color: '#f8f7ff',
                        border: '1px solid #45435c',
                        borderRadius: '14px',
                    },
                    success: {
                        iconTheme: {
                            primary: '#b3a5ff',
                            secondary: '#252438',
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: '#ef4444',
                            secondary: '#1f2937',
                        },
                    },
                }}
            />
        </main>
    );
}

export default App;
