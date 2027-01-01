import { analyzeTimeline } from './analyzer';
import { classifyCharacter } from './characters';
import { parseTimelineJson } from './parser';
import { generateTrivia } from './trivia';
import type { AnalysisResult } from './types';

export type WorkerInMessage = {
  type: 'analyze';
  file: File;
};

export type WorkerOutMessage =
  | { type: 'progress'; stage: 1 | 2 | 3; percent: number; label: string }
  | { type: 'done'; result: AnalysisResult }
  | { type: 'error'; message: string };

const MAX_FILE_BYTES = 350 * 1024 * 1024; // 350 MB client-side memory guard

self.onmessage = async (event: MessageEvent<WorkerInMessage>) => {
  if (event.data.type !== 'analyze') return;

  try {
    const file = event.data.file;
    if (file.size > MAX_FILE_BYTES) {
      throw new Error('ไฟล์ใหญ่เกิน 350 MB ลองเช็กว่าเป็นไฟล์ Timeline.json ของปีเดียวไหม');
    }

    self.postMessage({
      type: 'progress',
      stage: 1,
      percent: 18,
      label: 'อ่านเส้นทางกับระยะทางทั้งปี',
    } satisfies WorkerOutMessage);

    const text = await file.text();

    self.postMessage({
      type: 'progress',
      stage: 1,
      percent: 42,
      label: 'อ่านเส้นทางกับระยะทางทั้งปี',
    } satisfies WorkerOutMessage);

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error('อ่านไฟล์นี้ไม่สำเร็จ เช็กอีกทีว่าเป็นไฟล์ .json ที่ส่งออกจาก Google Maps ไหม');
    }

    const parsed = parseTimelineJson(json);

    self.postMessage({
      type: 'progress',
      stage: 2,
      percent: 70,
      label: 'คัดพื้นที่ที่ไปบ่อยกับตั้งคำถาม 5 ข้อ',
    } satisfies WorkerOutMessage);

    const stats = analyzeTimeline(parsed);
    const character = classifyCharacter(stats);
    const questions = generateTrivia(stats);

    self.postMessage({
      type: 'progress',
      stage: 3,
      percent: 96,
      label: 'เตรียมการ์ดสรุปไว้แชร์',
    } satisfies WorkerOutMessage);

    self.postMessage({
      type: 'done',
      result: { stats, character, questions },
    } satisfies WorkerOutMessage);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างอ่านไฟล์ ลองใหม่อีกครั้ง';
    self.postMessage({
      type: 'error',
      message,
    } satisfies WorkerOutMessage);
  }
};
