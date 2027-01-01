import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LoadingScreen } from './components/LoadingScreen';
import { ResultScreen } from './components/ResultScreen';
import { TriviaScreen } from './components/TriviaScreen';
import { UploadScreen } from './components/UploadScreen';
import type { AnalysisResult } from './lib/types';
import type { WorkerInMessage, WorkerOutMessage } from './lib/worker';

type ScreenState = 'upload' | 'loading' | 'trivia' | 'result';

export function App() {
  const [screen, setScreen] = useState<ScreenState>('upload');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadStage, setLoadStage] = useState<1 | 2 | 3>(1);
  const [loadPercent, setLoadPercent] = useState(12);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const handleFileSelected = (file: File) => {
    setErrorMessage(null);
    setLoadStage(1);
    setLoadPercent(12);
    setScreen('loading');

    workerRef.current?.terminate();
    const worker = new Worker(new URL('./lib/worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    const startedAt = Date.now();

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        setLoadStage(msg.stage);
        setLoadPercent(msg.percent);
      } else if (msg.type === 'done') {
        setLoadStage(3);
        setLoadPercent(100);
        setResult(msg.result);
        const elapsed = Date.now() - startedAt;
        const delay = Math.max(250, 900 - elapsed);
        window.setTimeout(() => {
          setScreen('trivia');
        }, delay);
        worker.terminate();
      } else if (msg.type === 'error') {
        setErrorMessage(msg.message);
        setScreen('upload');
        worker.terminate();
      }
    };

    worker.onerror = () => {
      setErrorMessage('เปิดไฟล์นี้ไม่ได้ ลองเลือกไฟล์ Timeline .json ใหม่อีกครั้ง');
      setScreen('upload');
      worker.terminate();
    };

    worker.postMessage({ type: 'analyze', file } satisfies WorkerInMessage);
  };

  const handleReset = () => {
    setResult(null);
    setAnswers([]);
    setErrorMessage(null);
    setScreen('upload');
  };

  return (
    <div className="min-h-dvh w-full bg-[#FAF7F2]">
      {/* Strictly Mobile-Only Frame (390-430px centered cleanly) */}
      <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-[#FAF7F2]">
        <AnimatePresence mode="wait">
          {screen === 'upload' && (
            <UploadScreen
              key="upload"
              onFileSelected={handleFileSelected}
              errorMessage={errorMessage}
            />
          )}
          {screen === 'loading' && (
            <LoadingScreen key="loading" stage={loadStage} percent={loadPercent} />
          )}
          {screen === 'trivia' && result && (
            <TriviaScreen
              key="trivia"
              questions={result.questions}
              onComplete={(finalAnswers) => {
                setAnswers(finalAnswers);
                setScreen('result');
              }}
            />
          )}
          {screen === 'result' && result && (
            <ResultScreen
              key="result"
              result={result}
              answers={answers}
              onReset={handleReset}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
