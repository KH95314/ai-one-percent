import { FRONTIER } from './bench'
import { KNOWLEDGE, QUESTIONS, type DimId, type L, type Lang } from './questions'

const NQ = QUESTIONS.length
const NK = KNOWLEDGE.length
const NT = NQ + NK
import type { BandId, FlagId, TierId } from './scoring'

export const UI = {
  title: { zh: 'AI 前 1% 測驗', en: 'The AI 1% Test' },
  headline: { zh: 'AI 前 1% 測驗：\n你是前百分之幾的人？', en: 'The AI 1% Test.\nWhere do you rank?' },
  /** The home page's link preview, broken to fit its narrow column. */
  previewHeadline: { zh: '你在 AI 時代\n是前百分之幾？', en: 'Where do you\nrank in the\nAI era?' },
  tagline: { zh: '你在 AI 時代是前百分之幾？', en: 'Where do you rank in the AI era?' },
  lede: {
    zh: `每天用 AI 聊天的人很多，產出因此翻倍再翻倍的人很少。這份測驗用 ${NQ} 個行為題問你過去 30 天實際做了什麼，再用 ${NK} 個有標準答案的知識題核對，量出你站在這條曲線的哪裡。`,
    en: `Plenty of people chat with AI every day. Very few have output that keeps doubling because of it. ${NQ} questions about what you actually did in the last 30 days, then ${NK} knowledge questions with one right answer to check them, place you on that curve.`,
  },
  start: { zh: '開始作答', en: 'Start the test' },
  resume: { zh: '接續上次的作答', en: 'Continue where you left off' },
  startMeta: { zh: `${NT} 題，約 6 分鐘，不需註冊`, en: `${NT} questions, about 6 minutes, no sign-up` },
  rulesTitle: { zh: '作答前，先看這四點', en: 'Four things before you begin' },
  rulesGo: { zh: '了解，開始第 1 題', en: 'Got it, start question 1' },
  rulesResume: { zh: '了解，繼續第 {n} 題', en: 'Got it, continue at question {n}' },
  rulesShort: { zh: '作答規則', en: 'Rules' },
  rules: [
    { zh: '依照過去 30 天的實際情況作答，不是你打算怎麼做。', en: 'Answer for the last 30 days as they were, not as you plan to work.' },
    { zh: '選項順序是打亂的，最長的不一定最好。', en: 'Options are shuffled. The longest one is not always the best.' },
    { zh: '互相矛盾的答案不會被採計，例如同時跑很多 agent 卻沒有任何花費。', en: 'Answers that contradict each other are not credited, such as many agents on no spend at all.' },
    { zh: `最後 ${NK} 題是知識題，有標準答案。不會就選「我不確定」，它的得分等於亂猜的平均。`, en: `The last ${NK} questions have one right answer. If you don’t know, pick “I’m not sure”: it scores what a blind guess earns on average.` },
  ],
  measures: { zh: '五個測量維度', en: 'Five things measured' },
  scaleCaption: {
    zh: '橫軸是對數刻度：每往右一格，人數少十倍。',
    en: 'The axis is logarithmic: each step right is ten times fewer people.',
  },
  inspired: {
    zh: '概念框架取自 Elad Gil 的文章〈AI 10X acceleration in 2027〉。本測驗為獨立製作，與作者無關。',
    en: 'The framing draws on Elad Gil’s essay “AI 10X acceleration in 2027”. This test is independent and not affiliated with the author.',
  },
  questionOf: { zh: '第 {n} 題，共 {total} 題', en: 'Question {n} of {total}' },
  back: { zh: '上一題', en: 'Back' },
  next: { zh: '下一題', en: 'Next' },
  finish: { zh: '看結果', en: 'See my result' },
  keys: { zh: '按 1–5 或 A–E 作答，↑↓ 在選項間移動，Enter 下一題，← 上一題', en: 'Press 1–5 or A–E to answer, ↑↓ to move between options, Enter for next, ← to go back' },
  progress: { zh: '作答進度', en: 'Progress' },
  knowledgeLabel: { zh: '知識題，有標準答案', en: 'Knowledge check, one right answer' },
  knowledgeShort: { zh: '知識', en: 'Knowledge' },
  knowledgeTitle: { zh: '知識題', en: 'Knowledge check' },
  knowledgeScore: { zh: '答對 {n} 題，共 {total} 題', en: '{n} of {total} correct' },
  knowledgeSub: {
    zh: `前面 ${NQ} 題是你自己說的，這 ${NK} 題有標準答案，用來核對。佔綜合分數 15%。`,
    en: `The first ${NQ} answers are your own account. These ${NK} have one right answer and check it. They carry 15% of the composite.`,
  },
  markRight: { zh: '答對', en: 'Correct' },
  markWrong: { zh: '答錯', en: 'Wrong' },
  markUnsure: { zh: '不確定', en: 'Not sure' },
  yourAnswer: { zh: '你選的', en: 'You chose' },
  correctAnswer: { zh: '正確答案', en: 'Correct answer' },
  reportTitle: { zh: '成績單', en: 'Score report' },
  sharedNotice: { zh: '這是別人分享的成績單。', en: 'This is someone else’s score report.' },
  sharedKnowledge: { zh: '題目和答案在你自己作答之後才會顯示。', en: 'The questions and answers appear once you have taken the test yourself.' },
  sharedCta: { zh: '換你了。你是前百分之幾？', en: 'Your turn. Where do you rank?' },
  estimateNote: { zh: '這是模型估計，不是調查數據。比較對象是全球知識工作者。', en: 'A model estimate, not survey data. Compared with knowledge workers worldwide.' },
  takeOwn: { zh: '測我自己的', en: 'Take the test myself' },
  top: { zh: '前', en: 'Top' },
  estimate: { zh: '估計落點', en: 'Estimated rank' },
  composite: { zh: '綜合分數', en: 'Composite score' },
  timeTitle: { zh: '時間位移（示意）', en: 'Time displacement (illustrative)' },
  illustrative: { zh: '示意：', en: 'Illustrative: ' },
  timeBehind: {
    zh: '你的工作方式，大約是領先使用者在 {y} 年第 {q} 季的做法，相差 {m} 個月。',
    en: 'You work roughly the way leading users did in Q{q} {y}, {m} months back.',
  },
  timeNow: { zh: '你的工作方式和現在的領先做法同步。', en: 'You work the way leading users do today.' },
  timeAhead: {
    zh: '你的工作方式比現在的領先做法早了大約 {m} 個月。',
    en: 'You work about {m} months ahead of today’s leading practice.',
  },
  months: { zh: '{m} 個月', en: '{m} mo' },
  curveTitle: { zh: '你在曲線上的位置', en: 'Where you sit on the curve' },
  curveTitleShared: { zh: '在曲線上的位置', en: 'Where this result sits on the curve' },
  curveY: { zh: '每單位工時的產出', en: 'Output per hour worked' },
  curveX: { zh: '人口百分位（對數刻度）', en: 'Population percentile (log scale)' },
  comparison: { zh: '約每 {n} 人只有 1 人到這裡', en: 'About 1 in {n} people get here' },
  pyramidNote: { zh: '各層人數僅供示意，未按實際比例繪製。', en: 'Crowd sizes are illustrative and not to scale.' },
  rankHook: { zh: '換作你，會在哪一層？', en: 'Where would you rank?' },
  you: { zh: '你', en: 'You' },
  /** The marker on a shared report, which the viewer did not answer. */
  them: { zh: '此成績', en: 'This result' },
  dimsTitle: { zh: '五維分數', en: 'Scores by dimension' },
  weakest: { zh: '最弱', en: 'Weakest' },
  strongest: { zh: '最強', en: 'Strongest' },
  whyTitle: { zh: '這一層代表什麼', en: 'What this level means' },
  flagsTitle: { zh: '閱卷註記', en: 'Marker’s notes' },
  planTitle: { zh: '30 天升級清單', en: 'Your 30-day plan' },
  planFor: { zh: '針對你最弱的維度：{d}', en: 'Aimed at your weakest dimension: {d}' },
  planTie: { zh: '五個維度分數相同，先從這裡開始：{d}', en: 'All five dimensions score the same, so start here: {d}' },
  week: { zh: '第 {n} 週', en: 'Week {n}' },
  shareTitle: { zh: '分享成績單', en: 'Share your report' },
  shareNote: {
    zh: '連結的網址（這一頁的網址也是）帶有你每一題的答案，拿到的人可以還原出來。不想公開答案，就只分享圖片。',
    en: 'The link’s address, like this page’s, holds your answer to every question, so anyone who has it can read them. The image carries no answers.',
  },
  copyText: { zh: '複製文案和結果連結', en: 'Copy text and result link' },
  copyLink: { zh: '複製連結', en: 'Copy link' },
  downloadPng: { zh: '下載 PNG 成績卡', en: 'Download PNG card' },
  shareX: { zh: '分享到 X', en: 'Share on X' },
  shareLine: { zh: '分享到 LINE', en: 'Share on LINE' },
  shareThreads: { zh: '分享到 Threads', en: 'Share on Threads' },
  shareNative: { zh: '分享成績卡', en: 'Share the card' },
  copied: { zh: '已複製', en: 'Copied' },
  copyFailed: { zh: '無法複製，請手動選取', en: 'Couldn’t copy. Select it manually' },
  downloaded: { zh: '已下載', en: 'Downloaded' },
  rendering: { zh: '製作中', en: 'Rendering' },
  retake: { zh: '重新作答', en: 'Retake the test' },
  methodTitle: { zh: '這個數字是怎麼算的', en: 'How this number is calculated' },
  method: {
    zh: `前 ${NQ} 題依行為成熟度計 0 到 100 分，各維度取平均。行為分數 = 加權平均的 75%（工作流與驗證各佔 25%、產出 20%、認知與槓桿各 15%）加上最弱維度的 25%。後 ${NK} 題知識題答對 100 分、答錯 0 分，選「我不確定」25 分，等於四選一亂猜的平均。綜合分數 = 行為分數的 85% 加知識分數的 15%。互相矛盾的回答不採計；回報的做法遠超過知識題表現時，最多再扣 5 分。百分位由綜合分數在對數刻度上換算，對照母體是全球知識工作者。要進前 1%，必須把整件工作交給 agent（並行 ${FRONTIER.fleet} 個以上，或最重要的週期性工作由 agent 從頭做到尾）、動工前就寫好驗收標準，而且實際交付量至少是過去的 2 倍；沒有早期存取的人，落點不會低於前 0.002%。`,
    en: `The first ${NQ} answers score 0 to 100 for behavioural maturity, averaged per dimension. Behaviour score = 75% of the weighted average (workflow and checks 25% each, output 20%, frontier and leverage 15% each) plus 25% of your weakest dimension. The ${NK} knowledge questions score 100 when right and 0 when wrong; “I’m not sure” scores 25, the average of a blind guess among four. Composite = 85% of the behaviour score plus 15% of the knowledge score. Answers that contradict each other are not credited, and up to 5 points come off when reported practice runs far ahead of the knowledge check. The percentile is converted from the composite on a log scale against knowledge workers worldwide. Entering the top 1% takes whole pieces of work handed to agents (${FRONTIER.fleet} or more in parallel, or your main recurring work delivered end to end by an agent) acceptance criteria written before work starts, and at least double the output you used to ship. Without early access a result cannot go below the top 0.002%.`,
  },
  edition: { zh: '題庫 {v} 版，前沿數值檢查於 {d}', en: 'Edition {v}, frontier values checked on {d}' },
  sourceModel: {
    zh: '百分位目前是模型估計，還沒有用真實作答校準。',
    en: 'The percentile is still a model estimate, not yet calibrated on real answers.',
  },
  sourceCollecting: {
    zh: '百分位目前是模型估計。已收集 {n} 份真實作答，滿 {min} 份後才改用真實資料校準。',
    en: 'The percentile is a model estimate for now. {n} real answers are in; it switches to calibration on real data at {min}.',
  },
  sourceData: {
    zh: '百分位以 {n} 份真實作答校準，更新於 {d}。',
    en: 'The percentile is calibrated on {n} real answers, updated {d}.',
  },
  stale: {
    zh: '這一版已經 {days} 天沒有對照前沿更新，題目描述的「領先做法」可能已經變成主流，結果會偏高。',
    en: 'This edition has not been checked against the frontier for {days} days. What it calls leading practice may be mainstream by now, so results may read high.',
  },
  otherEdition: {
    zh: '這份作答來自 {v} 版題庫，目前以 {cur} 版重新計分，數字可能和當時不同。',
    en: 'These answers were given on the {v} edition and are rescored on {cur}, so the numbers may differ from the original.',
  },
  partial: {
    zh: '這個連結來自較早的題目組合，後來新增的題目沒有作答，不計分。',
    en: 'This link comes from an earlier set of questions. Questions added since were not answered and are not scored.',
  },
  dataNotice: {
    zh: `為了校準百分位，完成作答時會匿名送出 ${NT} 個答案代碼、題庫版本和介面語言，不含任何個人資料。`,
    en: `To calibrate the percentile, finishing the test sends the ${NT} answer codes, the edition and the interface language anonymously. Nothing personal is sent.`,
  },
  optOut: { zh: '不要送出我的作答', en: 'Don’t send my answers' },
  optIn: { zh: '允許送出我的作答', en: 'Allow sending my answers' },
  optedOut: { zh: '你已選擇不送出。', en: 'You have opted out.' },
  sample: { zh: '範例成績單', en: 'Sample report' },
  curveHead: { zh: '多數人站在平的那一段。', en: 'Most people stand on the flat part.' },
  curveSub: { zh: '曲線到前 1% 才開始彎。', en: 'The curve only bends inside the top 1%.' },
  closeHead: { zh: '六分鐘，知道自己站在哪一層。', en: 'Six minutes to find out which tier is yours.' },
  rank: { zh: '評級', en: 'Rank' },
  ladderTitle: { zh: '七個階層，你在哪一層', en: 'Seven tiers. Which one is yours' },
  clean: { zh: '沒有矛盾作答，訊號乾淨。', en: 'No contradictory answers. The signal is clean.' },
  now: { zh: '現在', en: 'Now' },
  questions: { zh: '題', en: 'questions' },
  minutes: { zh: '分鐘', en: 'minutes' },
  dimensions: { zh: '維度', en: 'dimensions' },
  viewResult: { zh: '看我的成績單', en: 'See my report' },
  designSystem: { zh: '設計系統', en: 'Design system' },
  source: { zh: '原始碼（MIT）', en: 'Source (MIT)' },
  backHome: { zh: '回首頁', en: 'Back to start' },
  brokenLink: {
    zh: '這個成績連結不完整或已損壞，可能在複製時被截斷了。請向分享的人要一次完整的連結，或自己作答。',
    en: 'This result link is incomplete or damaged, perhaps cut off when it was copied. Ask the sender for the full link, or take the test yourself.',
  },
  dismiss: { zh: '知道了', en: 'Dismiss' },
  lang: { zh: 'English', en: '中文' },
  langLabel: { zh: 'Switch to English', en: '切換為繁體中文' },
} satisfies Record<string, L | L[]>

export const DIM_NAME: Record<DimId, L> = {
  frontier: { zh: '認知前沿度', en: 'Frontier awareness' },
  workflow: { zh: '工作流與並行度', en: 'Workflow and parallelism' },
  leverage: { zh: '槓桿與資源觀', en: 'Leverage and capital' },
  evals: { zh: '驗證與品味', en: 'Checks and taste' },
  output: { zh: '複利產出與資安', en: 'Compounding output and security' },
}

export const DIM_SHORT: Record<DimId, L> = {
  frontier: { zh: '認知', en: 'Frontier' },
  workflow: { zh: '工作流', en: 'Workflow' },
  leverage: { zh: '槓桿', en: 'Leverage' },
  evals: { zh: '驗證', en: 'Checks' },
  output: { zh: '產出', en: 'Output' },
}

export const DIM_DESC: Record<DimId, L> = {
  frontier: {
    zh: '你對 AI 能力的認知有多新，多久重測一次。',
    en: 'How current your picture of AI is, and how often you re-test it.',
  },
  workflow: {
    zh: '一個聊天視窗，還是多個 agent 同時替你工作。',
    en: 'One chat window, or several agents working for you at once.',
  },
  leverage: {
    zh: '你把 tokens 當成要省的費用，還是要配置的資本。',
    en: 'Whether tokens are a cost you trim or capital you allocate.',
  },
  evals: {
    zh: '你能不能定義「好」，並讓它被重複驗證。',
    en: 'Whether you can define “good” and have it checked repeatedly.',
  },
  output: {
    zh: '實際交付的倍數、放棄的速度、權限守得多緊。',
    en: 'What you really ship, how fast you abandon, how tightly you hold permissions.',
  },
}

export const BAND_NAME: Record<BandId, L> = {
  linear: { zh: '99% 線性', en: '99% linear' },
  exponential: { zh: '1% 指數', en: '1% exponential' },
  frontier: { zh: '0.0001% 前沿', en: '0.0001% frontier' },
}

export const TIER: Record<TierId, { name: L; why: L }> = {
  spectator: {
    name: { zh: '場外旁觀者', en: 'Spectator' },
    why: {
      zh: '你還站在場外。AI 對你來說是新聞，不是工具。你和前 1% 的差距不在技巧，在整個工作方式，而且這個差距每一季都在擴大：他們的產出在複利，你的沒有。好消息是起步成本從來沒有這麼低，一個月就能離開這一層。',
      en: 'You are still outside the game. AI is news to you, not a tool. The gap between you and the top 1% is not technique but an entire way of working, and it widens every quarter: their output compounds and yours does not. The good news is that starting has never been cheaper. A month is enough to leave this level.',
    },
  },
  chat: {
    name: { zh: '聊天視窗使用者', en: 'Chat-window user' },
    why: {
      zh: '你每天都在用 AI，但用法是問一句、答一句。這讓你覺得自己跟上了，實際上你的產出仍然是線性的：瓶頸還是你的工時，AI 只是一個比較快的搜尋引擎。卡住你的不是模型能力，是你從來沒有把一件事完整交出去過。',
      en: 'You use AI every day, one question and one answer at a time. That feels like keeping up, but your output is still linear: your hours are the bottleneck and AI is a faster search engine. What holds you back is not model capability. You have never handed over a whole piece of work.',
    },
  },
  power: {
    name: { zh: '線性的進階使用者', en: 'Power user, still linear' },
    why: {
      zh: '你很可能是身邊最會用 AI 的人，風險也在這裡：拿自己跟同事比，而不是跟曲線比。你的每一份產出仍然要經過你的手，一次一件、全程盯著。你優化的是自己的速度，不是一套能自己運轉的系統。',
      en: 'You are probably the best AI user around you, and that is the risk: measuring yourself against colleagues instead of the curve. Every output still passes through your hands, one piece at a time, watched throughout. You are optimising your own speed, not a system that runs without you.',
    },
  },
  rebuilder: {
    name: { zh: '工作流重構者', en: 'Workflow rebuilder' },
    why: {
      zh: '你已經重構了工作方式，離指數曲線只差一步，而這一步最難：把「我做得很快」變成「我不在場時系統也做得對」。卡住人的通常是驗證：沒有可以重複的驗收標準就不敢放手，不敢放手，並行度就上不去。',
      en: 'You have rebuilt how you work and are one step from the exponential curve. It is the hardest step: turning “I work fast” into “the system gets it right when I am not there”. Verification is usually what stops people here: without checks you can repeat you cannot let go, and without letting go you cannot run in parallel.',
    },
  },
  operator: {
    name: { zh: '指數操作者', en: 'Exponential operator' },
    why: {
      zh: '你在那 1% 裡。你把整件工作交出去，瓶頸從「做」移到了「審查和判斷」。接下來的風險是高原：流程能跑就不再重測，而模型每隔幾個月就讓你一半的鷹架變得多餘。你的對手是三個月前的自己。',
      en: 'You are in the 1%. You hand over whole pieces of work, and the bottleneck has moved from doing to reviewing and judging. The risk now is a plateau: the process works so you stop re-testing, while each new model makes half your scaffolding redundant. Your competition is you, three months ago.',
    },
  },
  architect: {
    name: { zh: '群集架構師', en: 'Swarm architect' },
    why: {
      zh: '你調度的是一支不睡覺的隊伍。限制你的已經不是模型，而是你定義「好」的速度，以及你願意把多少資本換成 tokens。你和最前沿的距離，只剩下拿到新能力的時間差。',
      en: 'You direct a team that never sleeps. Your limit is no longer the model but how fast you can define “good” and how much capital you will turn into tokens. The only distance left between you and the frontier is how early you get new capabilities.',
    },
  },
  frontier: {
    name: { zh: '前沿', en: 'Frontier' },
    why: {
      zh: '你活在其他人的未來。你現在看到的能力，多數人要 6 到 18 個月後才會相信。你的責任也跟著變了：你的判斷錯誤會被整個系統放大，所以評測和資安不是加分項，是地基。',
      en: 'You live in everyone else’s future. Most people will not believe what you see today for another 6 to 18 months. Your responsibility changes with that: the system amplifies your errors of judgement, so evals and security are the foundation, not extras.',
    },
  },
}

/** One-line verdict per dimension: [below 35, 35 to 69, 70 and above]. */
export const DIM_VERDICT: Record<DimId, [L, L, L]> = {
  frontier: [
    { zh: '你對 AI 的印象，停在上一次失望的時候。', en: 'Your picture of AI froze the last time it let you down.' },
    { zh: '你知道發生了什麼，但多半是聽說的，不是親手驗證的。', en: 'You know what is happening, mostly second-hand rather than tested yourself.' },
    { zh: '你的認知是自己量出來的，而且定期重量。', en: 'You measured your picture of AI yourself, and re-measure it.' },
  ],
  workflow: [
    { zh: '一個視窗，一問一答。你的工時仍是唯一的產能。', en: 'One window, one question at a time. Your hours are still the only capacity.' },
    { zh: '你會把工作交出去，但一次一件，而且全程盯著。', en: 'You do hand work over, one piece at a time, watching throughout.' },
    { zh: '多條工作線並行，你在審查，不是在做。', en: 'Several lines of work run at once. You review rather than do.' },
  ],
  leverage: [
    { zh: '你把 AI 當成一筆要省的費用。', en: 'You treat AI as a cost to keep down.' },
    { zh: '你願意付錢，但沒有算過它換回了什麼。', en: 'You pay willingly but have not worked out what it buys.' },
    { zh: '你把 tokens 當資本配置，而且算得出報酬。', en: 'You allocate tokens as capital and can state the return.' },
  ],
  evals: [
    { zh: '「看起來沒問題」就是你的驗收標準。', en: '“Looks fine” is your acceptance test.' },
    { zh: '你有標準，但只存在腦中，沒辦法重複。', en: 'You have standards, but only in your head, so they cannot be repeated.' },
    { zh: '你的標準寫得下來、跑得起來，還會做回歸測試。', en: 'Your standards are written down, runnable and regression-tested.' },
  ],
  output: [
    { zh: '用了 AI，交付量卻幾乎沒變。', en: 'You use AI, and ship about as much as before.' },
    { zh: '有變快，但還不到複利。', en: 'You are faster, but it is not compounding yet.' },
    { zh: '交付量明顯放大，你懂得及早放棄，權限也守得住。', en: 'You ship far more than before, abandon early and hold permissions tight.' },
  ],
}

export const FLAG: Record<FlagId, L> = {
  swarmOnBudget: {
    zh: '你說同時跑很多 agent，但過去 30 天的 AI 花費是 0 美元。這兩件事很難同時成立，所以並行這一題只以「一到兩個 agent」計分。',
    en: 'You report many agents in parallel on $0 of AI spend in the last 30 days. Both are unlikely to be true, so the parallel question is scored as “one or two agents”.',
  },
  unmeasured: {
    zh: '你回報 5 倍以上的產出，卻沒有拿任何標準來驗收。沒有量測的倍數只是感覺，所以產出這一題只以「2 倍到不到 5 倍」計分。',
    en: 'You report five times the output or more, with nothing to check the work against. An unmeasured multiple is a feeling, so the output question is scored as “double to just under five times”.',
  },
  openDoor: {
    zh: '你並行跑多個 agent，權限卻大多全開。產出越高，這個破口的代價越大，所以並行這一題只以「一到兩個 agent」計分。',
    en: 'You run agents in parallel with most permissions switched on. The more you ship, the more that gap costs, so the parallel question is scored as “one or two agents”.',
  },
  overclaim: {
    zh: '你回報的做法已經在前段，知識題卻答對不到一半。會這樣做事的人通常答得出這些題，所以扣了最多 5 分。',
    en: 'You report practice near the front, yet got fewer than half the knowledge questions right. People who work that way can usually answer them, so up to 5 points were taken off.',
  },
  theoryOnly: {
    zh: '你讀的比做的多：認知分數遠高於工作流分數。知道曲線在哪裡，不等於站在曲線上。',
    en: 'You read more than you do: frontier awareness far exceeds workflow. Knowing where the curve is does not put you on it.',
  },
}

export const GATED_NOTE: L = {
  zh: '你的分數已經越過前 0.002%，但更前面的位置只留給有早期存取的人。落點因此停在前 0.002%。',
  en: 'Your score goes past the top 0.002%, but the places beyond it are kept for people with early access. Your rank therefore stops at the top 0.002%.',
}

export const GATED_ONE_NOTE: L = {
  zh: `你的分數已到前 1% 的邊緣，但前 1% 有三個共同點你沒有同時做到：把整件工作交給 agent（並行 ${FRONTIER.fleet} 個以上，或最重要的週期性工作由 agent 從頭做到尾）、動工前就寫好驗收標準，以及實際交付量至少是過去的 2 倍。落點因此停在前 1.1%。`,
  en: `Your score reaches the edge of the top 1%, but you do not do all three things the top 1% share: handing whole pieces of work to agents (${FRONTIER.fleet} or more in parallel, or your main recurring work delivered end to end by an agent), writing acceptance criteria before work starts, and shipping at least double what you used to. Your rank therefore stops at the top 1.1%.`,
}

/** A step in the 30-day plan. */
type Steps = [L, L, L, L]

/**
 * The 30-day plan for the weakest dimension, by how far along the person is in it:
 * [below 35: first steps, 35 to 69: build the habit, 70 and above: keep it sharp].
 */
export const PLAN: Record<DimId, [Steps, Steps, Steps]> = {
  frontier: [
    [
      { zh: '列出 3 件你覺得「AI 做不好」的事，用付費等級的最新模型各試一次，記下結果。', en: 'List 3 things you think AI does badly. Try each once on a current paid-tier model and note what happens.' },
      { zh: '訂閱一個官方來源，例如任一家模型公司的更新公告。每次更新讀標題就好。', en: 'Follow one official source, such as a model maker’s release announcements. Reading the headlines is enough.' },
      { zh: '把一件你平常要花 30 分鐘的事整件交給 AI，看它能做到哪裡。', en: 'Hand AI one whole job that normally takes you 30 minutes and see how far it gets.' },
      { zh: '月底回頭看第 1 週那 3 件事，哪些已經做得到了？把清單留著，三個月後再試。', en: 'At month end go back to the 3 things from week 1. Which work now? Keep the list and try again in three months.' },
    ],
    [
      { zh: '列出 10 件你認定「AI 做不到」的事，用目前最強的付費模型逐一重測，記下結果。', en: 'List 10 things you believe AI cannot do. Re-test each on the strongest paid model and record what happens.' },
      { zh: '交給 agent 一個你估計要 2 小時以上的完整任務，中途不介入，看它能走多遠。', en: 'Give an agent a complete task you estimate at over 2 hours. Do not step in. See how far it gets.' },
      { zh: '訂閱兩個一手來源（模型的 release notes 和 system card），退訂一個二手解讀。', en: 'Follow two primary sources (model release notes and system cards) and drop one second-hand commentator.' },
      { zh: '把重測清單變成固定習慣：每次主要模型更新的那一週重跑，記下哪些「不行」變成了「行」。', en: 'Make the re-test list a habit: re-run it the week of every major model release and note what flipped to “works”.' },
    ],
    [
      { zh: '把你的失敗任務清單變成可以一鍵重跑的測試，新模型上線當天就跑。', en: 'Turn your list of failed tasks into a test you can re-run in one step, and run it the day a model lands.' },
      { zh: '記錄你交出去的最長任務跑了多久，每季更新一次，看它怎麼變化。', en: 'Record how long your longest hand-off ran. Update it every quarter and watch how it changes.' },
      { zh: '申請至少一個早期存取或測試版計畫。', en: 'Apply for at least one early-access or beta programme.' },
      { zh: '把這一季「以前不行、現在行」的清單寫下來，分享給團隊。', en: 'Write up this quarter’s list of what used to fail and now works, and share it with your team.' },
    ],
  ],
  workflow: [
    [
      { zh: '挑一件每週都要做的事，這週先請 AI 做出初稿，你再修改。', en: 'Pick something you do every week. This week have AI write the first draft, then edit it.' },
      { zh: '同一件事，這次先用三四句話寫清楚「要什麼、什麼算完成」，再交給 AI。', en: 'The same job again, but first write three or four sentences on what you want and what counts as done.' },
      { zh: '試一次能自己連續做多步的 agent 工具，交給它一件 10 到 20 分鐘的小任務。', en: 'Try an agent tool that carries out many steps by itself. Give it one small job of 10 to 20 minutes.' },
      { zh: '記下這個月哪些事是 AI 起頭的、哪些是你從零開始。下個月多換一件過去。', en: 'Note which jobs AI started this month and which you started from nothing. Move one more across next month.' },
    ],
    [
      { zh: '挑一項每週重複的工作，寫成規格加驗收條件，整件交給 agent，不要逐句修改。', en: 'Pick one weekly task. Write a spec with acceptance criteria and hand over the whole thing, without line edits.' },
      { zh: '同時開 3 個 agent 做 3 條互不相依的工作線，各用獨立工作區。你只做審查。', en: 'Run 3 agents on 3 independent lines of work, each in its own workspace. You only review.' },
      { zh: '把其中一條排程化：定時觸發，失敗時自動通知你。', en: 'Put one of those lines on a schedule: triggered by time, alerting you on failure.' },
      { zh: '算出這個月「親手做」和「審查」的時間比。目標是審查超過一半。', en: 'Work out this month’s ratio of doing to reviewing. Aim for reviewing to exceed half.' },
    ],
    [
      { zh: '找出你還在親手做的最大一塊工作，寫成規格交給 agent。', en: 'Find the largest piece of work you still do by hand. Write it up as a spec and hand it to an agent.' },
      { zh: '把並行的工作線交給程式調度，你只處理它標記的例外。', en: 'Let software dispatch your parallel lines of work. You handle only the exceptions it flags.' },
      { zh: '為每條自動流程加上失敗通知和自動重試，測一次「我三天不在」會怎樣。', en: 'Add failure alerts and automatic retries to each automated flow, then test what happens when you are away for three days.' },
      { zh: '刪掉一個新模型已經不需要的鷹架或提示，確認結果沒有變差。', en: 'Remove one piece of scaffolding or prompting a newer model no longer needs, and confirm results hold.' },
    ],
  ],
  leverage: [
    [
      { zh: '記下這週每一次用 AI：做了什麼、大概省了幾分鐘。', en: 'Note every time you use AI this week: what for, and roughly how many minutes it saved.' },
      { zh: '如果你用的是免費版，升級一個付費方案一個月，同一件事兩邊各做一次來比較。', en: 'If you are on a free tier, pay for one plan for a month and do the same job on both to compare.' },
      { zh: '拿同一件工作試兩個不同的模型或工具，記下哪個做得比較好。', en: 'Try the same job on two different models or tools and note which does it better.' },
      { zh: '把省下的時間換算成你的時薪，和這個月的花費比一比，再決定下個月怎麼調整。', en: 'Turn the time saved into money at your hourly rate, compare it with this month’s spend, and adjust next month.' },
    ],
    [
      { zh: '算出你的時薪，再算上個月的 AI 花費替你換回了幾個小時。', en: 'Work out your hourly rate, then how many hours last month’s AI spend bought back.' },
      { zh: '做一個有上限的實驗：先定好這個月最多多花多少，全部用在最強的模型上，記下多換回幾個小時。', en: 'Run a capped experiment: set the most you will add this month, spend it on the strongest model, and record the hours it buys back.' },
      { zh: '記錄每條工作線的花費和成果，找出每一美元報酬最高的那一條。', en: 'Log spend and results per line of work. Find the one with the highest return per dollar.' },
      { zh: '停掉報酬最低的用法，把那筆預算移到報酬最高的那一條。', en: 'Stop the lowest-returning use and move that budget to the highest-returning line.' },
    ],
    [
      { zh: '列出每條工作線這個月的花費和成果，算出每一美元的報酬。', en: 'List this month’s spend and results for each line of work and work out the return per dollar.' },
      { zh: '停掉報酬最低的那一條，把資源移到報酬最高的那一條。', en: 'Stop the line with the lowest return and move its resources to the one with the highest.' },
      { zh: '大量而簡單的工作改用便宜的模型，用你自己的測試確認品質沒有掉。', en: 'Move simple, high-volume work to a cheaper model, and confirm with your own tests that quality holds.' },
      { zh: '把分派規則寫進系統，新模型上線時重測並更新。', en: 'Write the routing rules into the system, then re-test and update them when a model ships.' },
    ],
  ],
  evals: [
    [
      { zh: '下次收下 AI 的產出之前，先拿原始資料或需求核對三個重點。', en: 'Before you next accept AI’s output, check three key points against the source or the brief.' },
      { zh: '為你最常交給 AI 的一件事，寫下三條「這樣才算好」的標準。', en: 'For the job you give AI most often, write down three things that make a result good.' },
      { zh: 'AI 做錯時不要只按重新生成。寫出哪裡錯、為什麼錯，再請它改。', en: 'When AI gets it wrong, don’t just regenerate. Say what is wrong and why, then ask for the fix.' },
      { zh: '把這個月它犯過的錯整理成一份清單，下次交辦前先貼給它。', en: 'Collect this month’s mistakes into one list and give it to AI before the next job.' },
    ],
    [
      { zh: '為你最常交給 AI 的任務寫一份評分準則：什麼算好，什麼直接退件。', en: 'Write a rubric for the task you delegate most: what counts as good and what is rejected outright.' },
      { zh: '收集 20 個真實案例，包含 AI 過去做錯的，做成固定測試集。', en: 'Collect 20 real cases, including ones AI got wrong, as a fixed test set.' },
      { zh: '每次改 prompt 或換模型都跑這 20 題。用分數決定，不憑感覺。', en: 'Run those 20 on every prompt or model change. Decide by score, not by feel.' },
      { zh: '把準則交給另一個模型當評審，抽 10 題核對它和你的判斷是否一致。', en: 'Give the rubric to a second model as judge and check 10 cases against your own verdicts.' },
    ],
    [
      { zh: '把測試集擴充到涵蓋這一季每一次真實失敗。', en: 'Extend your test set to cover every real failure from this quarter.' },
      { zh: '抽 20 題，核對自動評審和你本人判斷的一致率。低於九成就修準則。', en: 'Take 20 cases and check how often the automated judge agrees with you. Below nine in ten, fix the rubric.' },
      { zh: '每次換模型或改提示都跑完整測試，把分數存成歷史紀錄。', en: 'Run the full test set on every model or prompt change and keep the scores as a history.' },
      { zh: '請一位同事照你的準則獨立評 10 題，看結論是否一致。', en: 'Ask a colleague to grade 10 cases with your rubric, without you, and see if the verdicts match.' },
    ],
  ],
  output: [
    [
      { zh: '記下這週實際交出去的東西：寄出的、上線的、交件的。草稿不算。', en: 'Note what you actually delivered this week: sent, launched, handed in. Drafts do not count.' },
      { zh: '挑其中一件，下週整件用 AI 協助完成，記下花了多少時間。', en: 'Pick one of those and do all of it with AI’s help next week. Note how long it takes.' },
      { zh: '看一遍你常用的 AI 工具的資料和權限設定，關掉用不到的。', en: 'Go through the data and permission settings of the AI tools you use, and switch off what you don’t need.' },
      { zh: '立一條規則：客戶資料、密碼和金鑰不貼進對話。', en: 'Set one rule: no customer data, passwords or keys pasted into a conversation.' },
    ],
    [
      { zh: '開始記錄每週已交付的東西：上線、送出、收款。草稿不算。', en: 'Start logging what ships each week: launched, sent, paid. Drafts do not count.' },
      { zh: `立一條規則：agent 偏離超過 ${FRONTIER.driftMinutes} 分鐘就砍掉重開，不再來回修。`, en: `Set a rule: an agent off course for over ${FRONTIER.driftMinutes} minutes is killed and restarted, not repaired.` },
      { zh: '挑一個重要任務，同時跑 3 種做法，只留最好的一個。', en: 'Take one important task, run 3 approaches at once and keep only the best.' },
      { zh: '檢查所有 agent 的權限：改為最小權限，機密移出 context，外部內容視為不可信。', en: 'Audit every agent’s permissions: least privilege, secrets out of context, outside content untrusted.' },
    ],
    [
      { zh: '重要任務一律同時跑幾種做法，只留最好的一個。', en: 'For every important task, run several approaches at once and keep only the best.' },
      { zh: '為所有 agent 加上稽核紀錄，查得到誰在什麼時候做了什麼。', en: 'Give every agent an audit log that shows what it did and when.' },
      { zh: '檢查一次權限：有沒有哪個 agent 拿到的比它需要的多。', en: 'Review permissions once: does any agent hold more than it needs?' },
      { zh: '把這一季的交付紀錄和上一季比，找出沒有跟著放大的那一段。', en: 'Compare this quarter’s shipping record with last quarter’s and find the part that did not grow.' },
    ],
  ],
}

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

export const verdictIndex = (score: number) => (score < 35 ? 0 : score < 70 ? 1 : 2)

export function timeLine(lang: Lang, months: number, q: { year: number; quarter: number }): string {
  if (months === 0) return UI.timeNow[lang]
  const tpl = months < 0 ? UI.timeBehind[lang] : UI.timeAhead[lang]
  const line = fill(tpl, { y: q.year, q: q.quarter, m: Math.abs(months) })
  return lang === 'en' && Math.abs(months) === 1 ? line.replace('1 months', '1 month') : line
}

/**
 * Text written to the person who answered, turned to the third person for a shared report: the
 * one reading it did not answer. Used on the dimension verdicts and the time line.
 */
export function aboutThem(lang: Lang, text: string): string {
  if (lang === 'zh') return text.replace(/你/g, '對方')
  return text
    .replace(/\byourself\b/g, 'themselves')
    .replace(/\bYour\b/g, 'Their')
    .replace(/\byour\b/g, 'their')
    .replace(/\bYou\b/g, 'They')
    .replace(/\byou\b/g, 'them')
}

/** The headline on one line, for the tab title and the share card. */
export const headlineOneLine = (lang: Lang) => UI.headline[lang].replace('\n', lang === 'zh' ? '' : ' ')

export function comparisonLine(topPct: number, lang: Lang) {
  if (topPct > 50) return ''
  const n = (100 / topPct).toLocaleString('en-US', { maximumSignificantDigits: 2 })
  return fill(UI.comparison[lang], { n })
}
