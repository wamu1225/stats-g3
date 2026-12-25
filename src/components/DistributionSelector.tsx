// src/components/DistributionSelector.tsx  (stats-g3)
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, HelpCircle } from 'lucide-react';

interface Question {
  id: string;
  text: string;
  options: { label: string; nextId: string | null; result?: string }[];
}

const flow: Record<string, Question> = {
  start: {
    id: 'start',
    text: 'いま、どんなことを知りたい？',
    options: [
      { label: 'データの整理・グラフの読み方を学びたい', nextId: 'desc' },
      { label: '確率の計算を学びたい', nextId: 'prob' },
      { label: '確率分布（正規・二項）を理解したい', nextId: 'dist' },
      { label: '推定・検定の基礎を知りたい', nextId: 'infer' },
    ]
  },
  desc: {
    id: 'desc',
    text: 'どのテーマですか？',
    options: [
      { label: '平均・中央値・最頻値', nextId: null, result: '1.1-descriptive' },
      { label: '分散・標準偏差・箱ひげ図', nextId: null, result: '1.6-dispersion' },
      { label: 'ヒストグラム・度数分布表', nextId: null, result: '1.2-visualization' },
      { label: '散布図・相関・クロス集計', nextId: null, result: '1.5-correlation' },
      { label: '回帰直線・予測', nextId: null, result: '5.1-regression' },
      { label: 'データの集め方・調査の設計', nextId: null, result: '1.3-data-collection' },
      { label: '時系列データ・移動平均・指数', nextId: null, result: '1.4-timeseries' },
    ]
  },
  prob: {
    id: 'prob',
    text: '確率のどのテーマですか？',
    options: [
      { label: '確率の定義・加法定理・条件付き確率', nextId: null, result: '2.1-probability' },
      { label: '組み合わせと二項分布', nextId: null, result: '3.1-discrete' },
    ]
  },
  dist: {
    id: 'dist',
    text: 'どの確率分布ですか？',
    options: [
      { label: '二項分布（コイン・不良品の個数など）', nextId: null, result: '3.1-discrete' },
      { label: '正規分布・標準化', nextId: null, result: '3.2-continuous' },
    ]
  },
  infer: {
    id: 'infer',
    text: 'どのテーマですか？',
    options: [
      { label: '標本平均の分布（中心極限定理）', nextId: null, result: '3.3-clt' },
      { label: '推定（信頼区間）の基礎', nextId: null, result: '4.1-estimation' },
      { label: '検定（仮説検定）の入門', nextId: null, result: '4.2-testing' },
      { label: '割合（母比率）の推定と検定', nextId: null, result: '4.4-proportion' },
    ]
  },
};

interface Props {
  onSelect: (id: string) => void;
}

export const DistributionSelector: React.FC<Props> = ({ onSelect }) => {
  const [currentId, setCurrentId] = useState('start');
  const [history, setHistory] = useState<string[]>([]);

  const handleOption = (nextId: string | null, result?: string) => {
    if (result) {
      onSelect(result);
    } else if (nextId) {
      setHistory([...history, currentId]);
      setCurrentId(nextId);
    }
  };

  const handleBack = () => {
    const prev = history[history.length - 1];
    if (prev) {
      setCurrentId(prev);
      setHistory(history.slice(0, -1));
    }
  };

  const current = flow[currentId];

  return (
    <div className="diag-card">
      <div className="diag-head">
        <span className="diag-icon"><Sparkles size={18} /></span>
        <div>
          <h2 className="diag-title">どこから始める？</h2>
          <span className="diag-kicker">はじめの一歩ナビ</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentId}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
        >
          <p className="diag-q">{current.text}</p>
          <div className="diag-list">
            {current.options.map((opt, i) => (
              <button key={i} className="diag-row" onClick={() => handleOption(opt.nextId, opt.result)}>
                <span className="diag-label">{opt.label}</span>
                <span className="diag-arrow"><ArrowRight size={16} /></span>
              </button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      {history.length > 0 && (
        <button onClick={handleBack} className="diag-back">← 前の質問にもどる</button>
      )}

      <div className="diag-foot">
        <HelpCircle size={14} />
        <span>選んだ内容を解説している頁へ移ります。</span>
      </div>
    </div>
  );
};
