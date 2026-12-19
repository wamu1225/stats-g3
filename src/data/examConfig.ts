// 統計検定3級 試験情報の唯一のソース
// 試験要件が変わった場合はこのファイルのみを更新する

export const EXAM_CONFIG = {
  duration: 60,                  // 試験時間（分）
  questionCount: '30問程度',      // 出題数
  passingScore: 65,              // 合格基準（点）。公式の「合格水準」で確認（2026年12月）
  passingScoreLabel: '100点満点中65点以上',
  format: 'CBT方式（選択式）',
} as const;
