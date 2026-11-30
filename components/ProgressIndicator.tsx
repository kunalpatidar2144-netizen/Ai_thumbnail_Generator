



import React from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Layers } from 'lucide-react';

interface ProgressIndicatorProps {
    current: number;
    total: number;
    message?: string;
    batchInfo?: {
        currentBatch: number;
        totalBatches: number;
        batchSize: number;
    };
}

const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
    current,
    total,
    message,
    batchInfo
}) => {
    const percentage = Math.round((current / total) * 100);

    const steps = [
        'Enhancing your prompt...',
        'Generating landscape thumbnails...',
        'Creating portrait thumbnails...',
        'Finalizing your thumbnails...'
    ];

    const currentStep = Math.min(Math.floor((current / total) * steps.length), steps.length - 1);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto w-full max-w-md rounded-2xl border border-[#e9e7ed] bg-white/95 p-6 shadow-[0_20px_55px_rgba(42,38,64,0.1)] backdrop-blur-sm"
        >
            <div className="text-center mb-4">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="inline-block mb-3"
                >
                    <RefreshCw className="h-8 w-8 text-[#7665db]" />
                </motion.div>
                <h3 className="mb-2 text-xl font-bold text-[#302f3e]">
                    Creating Your Thumbnails
                </h3>
                <p className="text-sm leading-relaxed text-[#858390]">
                    {message || steps[currentStep]}
                </p>

                
                {batchInfo && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 flex items-center justify-center gap-2 text-xs text-[#8b8995]"
                    >
                        <Layers className="h-3 w-3" />
                        <span>
                            Batch {batchInfo.currentBatch}/{batchInfo.totalBatches}
                            ({batchInfo.batchSize} concurrent)
                        </span>
                    </motion.div>
                )}
            </div>

            
            <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[#eeedf3]">
                <motion.div
                    className="h-2 rounded-full bg-gradient-to-r from-[#7764e8] to-[#e88777]"
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                />
            </div>

            
            <div className="flex justify-between text-sm text-[#858390]">
                <span>{current} of {total}</span>
                <span>{percentage}%</span>
            </div>

            
            <div className="flex justify-center mt-4 space-x-2">
                {Array.from({ length: total }, (_, i) => (
                    <motion.div
                        key={i}
                        className={`w-2 h-2 rounded-full ${
                            i < current ? 'bg-[#7764e8]' : 'bg-[#e6e3ec]'
                        }`}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: i * 0.1 }}
                    />
                ))}
            </div>
        </motion.div>
    );
};

export default ProgressIndicator;
