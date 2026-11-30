import React, { useState, DragEvent, ChangeEvent } from 'react';
import { ImagePlus, UploadCloud } from 'lucide-react';
import { cn } from '../lib/utils';

interface ImageUploaderProps {
    uploadedImage: string | null;
    onImageUpload: (file: File) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ uploadedImage, onImageUpload }) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            onImageUpload(e.target.files[0]);
        }
    };

    const handleDragEvents = (e: DragEvent<HTMLLabelElement>, dragging: boolean) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(dragging);
    };

    const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
        handleDragEvents(e, false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            if (e.dataTransfer.files[0].type.startsWith('image/')) {
                onImageUpload(e.dataTransfer.files[0]);
            } else {
                console.warn('Please drop an image file.');
            }
        }
    };

    return (
        <label
            htmlFor="file-upload"
            className="group block w-full cursor-pointer"
            onDragEnter={(e) => handleDragEvents(e, true)}
            onDragLeave={(e) => handleDragEvents(e, false)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
        >
            <div className={cn(
                'relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#d9d4e5] bg-white transition-all duration-200 sm:aspect-[5/4]',
                isDragging && 'border-[#7764e8] bg-[#f3f0ff] ring-4 ring-violet-100',
                uploadedImage && 'border-solid border-[#e7e3ef]'
            )}>
                {uploadedImage ? (
                    <>
                        <img src={uploadedImage} alt="Uploaded preview" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 via-black/20 to-transparent p-4 pt-12">
                            <span className="text-sm font-semibold text-white">Photo ready</span>
                            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                                <UploadCloud className="h-3.5 w-3.5" />
                                Change photo
                            </span>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center px-5 text-center">
                        <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#f2efff] text-[#7262d4] shadow-[inset_0_0_0_1px_rgba(114,98,212,0.08)] transition-transform duration-200 group-hover:-translate-y-1">
                            <ImagePlus className="h-7 w-7" strokeWidth={1.7} />
                        </span>
                        <p className="text-base font-bold text-[#3d3b4a]">{isDragging ? 'Drop your photo here' : 'Drop your photo to get started'}</p>
                        <p className="mt-1.5 text-sm text-[#92909c]">or <span className="font-semibold text-[#6d5bd0] underline decoration-[#d8d1ff] underline-offset-4">browse files</span></p>
                        <span className="mt-5 rounded-full bg-[#f5f4f8] px-3 py-1 text-[11px] font-medium text-[#92909c]">PNG, JPG or WEBP</span>
                    </div>
                )}
            </div>
            <input id="file-upload" type="file" className="sr-only" accept="image/png, image/jpeg, image/webp" onChange={handleFileChange} />
        </label>
    );
};

export default ImageUploader;
