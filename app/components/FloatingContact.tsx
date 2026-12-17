'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Send,
  BookOpen,
  CreditCard,
  UserRound,
  Award,
  Video,
  HelpCircle,
  Bot,
  RotateCcw,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

/* -------------------------------------------------------------------------- */
/*  Config — apni site ke hisaab se yahan badlein                              */
/* -------------------------------------------------------------------------- */

const WHATSAPP_NUMBER = '918340593996';
const WHATSAPP_DISPLAY = '+91 83405 93996';

const ROUTES = {
  courses: '/courses',
  register: '/register',
  login: '/login',
  forgotPassword: '/forgot-password',
  myCourses: '/account/dashboard',
};

const STORAGE_KEY = 'upskills-chat-v1';
const TEASER_KEY = 'upskills-chat-teaser-seen';

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

type Action = {
  label: string;
  href: string;
  external?: boolean;
  kind?: 'primary' | 'whatsapp';
};

type Suggestion = { label: string; message: string };

type Message = {
  id: number;
  text: string;
  sender: 'bot' | 'user';
  time: string;
  actions?: Action[];
  suggestions?: Suggestion[];
};

type ActionKey = 'courses' | 'register' | 'login' | 'forgotPassword' | 'myCourses';

type FAQ = {
  keywords: string[];
  answer: string;
  actions?: ActionKey[];
  suggestions?: Suggestion[];
};

/* -------------------------------------------------------------------------- */
/*  Content                                                                    */
/* -------------------------------------------------------------------------- */

const ACTION_MAP: Record<ActionKey, Action> = {
  courses: { label: 'Courses dekhein', href: ROUTES.courses, kind: 'primary' },
  register: { label: 'Account banayein', href: ROUTES.register, kind: 'primary' },
  login: { label: 'Login karein', href: ROUTES.login, kind: 'primary' },
  forgotPassword: { label: 'Password reset karein', href: ROUTES.forgotPassword, kind: 'primary' },
  myCourses: { label: 'My Courses kholein', href: ROUTES.myCourses, kind: 'primary' },
};

const whatsappUrl = (query: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello UpSkills Support Team! 👋\n\nMy Query: ${query}\n\nPlease assist me.`
  )}`;

const WELCOME_TEXT =
  'Hello! UpSkills mein aapka swagat hai 👋\n\nMain aapka Student Support Assistant hoon. Neeche se topic chuniye ya apna sawaal type kariye.';

const GREETING_TEXT =
  'Hello! 👋 Main aapki kya help kar sakta hoon?\n\nCourses, payment, login, video ya certificate — kisi bhi topic ke baare mein pooch sakte hain.';

const GREETING_WORDS = [
  'hello',
  'hi',
  'hey',
  'namaste',
  'hii',
  'hlo',
  'help',
  'start',
  'good morning',
  'good evening',
  'good afternoon',
];

const FAQS: FAQ[] = [
  {
    keywords: [
      'courses',
      'available course',
      'course list',
      'which course',
      'course details',
      'syllabus',
    ],
    answer:
      'UpSkills par aap alag-alag subjects ke online courses dekh sakte hain. 📚\n\nCourses section mein syllabus aur pricing dono milenge.',
    actions: ['courses'],
    suggestions: [
      { label: 'Enroll kaise karein?', message: 'Course enrollment kaise karein' },
      { label: 'Payment problem', message: 'Payment failed ho gaya' },
    ],
  },
  {
    keywords: [
      'enroll',
      'enrollment',
      'admission',
      'join course',
      'buy course',
      'purchase course',
      'register course',
    ],
    answer:
      'Course enrollment bahut easy hai! 🎓\n\n1. UpSkills account mein login karein.\n2. Apna course select karein.\n3. Enroll Now par click karein.\n4. Course paid hai toh payment complete karein.\n5. My Courses mein course access karein.',
    actions: ['login', 'courses'],
    suggestions: [
      { label: 'Payment failed', message: 'Payment failed ho gaya' },
      { label: 'Account banana hai', message: 'Create account karna hai' },
    ],
  },
  {
    keywords: ['payment', 'paisa', 'fees', 'fee', 'price', 'pricing'],
    answer: 'Payment mein kya problem aa rahi hai? Neeche se chuniye. 💳',
    suggestions: [
      { label: 'Payment failed ho gaya', message: 'Payment failed ho gaya' },
      { label: 'Paisa kata, course nahi dikha', message: 'Payment done but course not showing' },
      { label: 'Refund chahiye', message: 'Refund request karna hai' },
    ],
  },
  {
    keywords: [
      'payment failed',
      'payment problem',
      'payment issue',
      'payment error',
      'transaction failed',
      'payment pending',
      'money deducted',
      'amount deducted',
      'payment unsuccessful',
      'failed',
      'fail',
    ],
    answer:
      'Sorry for the inconvenience! Payment problem ke liye ye steps follow karein. 💳\n\n1. Internet connection check karein.\n2. Payment status verify karein.\n3. Paisa kat gaya hai toh dobara payment karne se pehle transaction status dekh lein.\n4. Transaction ID aur payment screenshot WhatsApp par bhejein.\n\nHamari team aapki problem verify karne mein help karegi.',
  },
  {
    keywords: [
      'payment successful',
      'paid but',
      'course not showing',
      'course not visible',
      'not enrolled',
      'payment done',
      'money deducted course',
      'payment completed',
    ],
    answer:
      'Payment successful hai lekin course nahi dikh raha? Pareshan na hon. 😊\n\n1. Logout karke dobara login karein.\n2. My Courses section check karein.\n3. Payment receipt aur Transaction ID ready rakhein.\n4. Course phir bhi na dikhe toh WhatsApp par complaint bhejein.\n\nSupport team ko registered email aur transaction details dein.',
    actions: ['myCourses'],
  },
  {
    keywords: [
      'login',
      'login problem',
      'cannot login',
      'unable to login',
      'sign in',
      'account login',
      'login failed',
    ],
    answer:
      'Login problem solve karne ke liye ye try karein. 🔐\n\n1. Registered email sahi enter karein.\n2. Password dhyan se check karein.\n3. Internet connection check karein.\n4. Zaroorat ho toh password reset karein.',
    actions: ['login', 'forgotPassword'],
    suggestions: [{ label: 'Account banana hai', message: 'Create account karna hai' }],
  },
  {
    keywords: [
      'forgot password',
      'reset password',
      'password forgotten',
      'change password',
      'password not working',
    ],
    answer:
      'Password reset karne ke liye:\n\n1. Login page par Forgot Password dabayein.\n2. Registered email enter karein.\n3. Email mein aaye instructions follow karein.\n\nEmail na mile toh Spam folder bhi check karein.',
    actions: ['forgotPassword'],
  },
  {
    keywords: [
      'register',
      'registration',
      'signup',
      'sign up',
      'create account',
      'new account',
      'account create',
    ],
    answer:
      'Account banane ke liye:\n\n1. Register page kholein.\n2. Naam, email aur required details bharein.\n3. Password set karein.\n4. Registration complete karke login karein.',
    actions: ['register'],
  },
  {
    keywords: [
      'video',
      'video not playing',
      'video problem',
      'video loading',
      'video buffering',
      'lesson video',
      'video not working',
    ],
    answer:
      'Video play nahi ho raha? Ye steps try karein. 🎬\n\n1. Internet connection check karein.\n2. Page refresh karein.\n3. Chrome browser update karein.\n4. Browser cache clear karein.\n5. Kisi doosre browser mein try karein.\n\nPhir bhi problem ho toh course name aur lesson details WhatsApp par bhejein.',
  },
  {
    keywords: [
      'certificate',
      'certificate download',
      'certificate not showing',
      'completion certificate',
      'certificate issue',
    ],
    answer:
      'Certificate ke liye:\n\n1. Account mein login karein.\n2. Course completion requirements check karein.\n3. Course complete hone ke baad Certificates section kholein.\n4. Certificate download karein.\n\nCertificate na dikhe toh course name ke saath support team ko batayein.',
    actions: ['myCourses'],
  },
  {
    keywords: [
      'quiz',
      'quiz problem',
      'quiz not working',
      'assignment',
      'assignment problem',
      'submit assignment',
      'test problem',
    ],
    answer:
      'Quiz aur Assignment ke liye:\n\n1. Apna enrolled course kholein.\n2. Related lesson ya quiz section mein jaayein.\n3. Instructions dhyan se padhein.\n4. Submission complete karein.\n\nSubmit nahi ho raha ya upload error aa raha hai toh screenshot ke saath WhatsApp karein.',
    actions: ['myCourses'],
  },
  {
    keywords: ['profile', 'update profile', 'change email', 'change phone', 'personal details'],
    answer:
      'Profile update karne ke liye apne account ke Profile section mein jaayein. Wahan personal details dekh aur badal sakte hain.\n\nEmail jaisi important detail badalne mein problem ho toh support team se contact karein.',
  },
  {
    keywords: ['refund', 'refund policy', 'money refund', 'payment return', 'refund request'],
    answer:
      'Refund ke liye support team se contact karein.\n\nRegistered email, course name aur transaction ID share karein. Team eligibility aur policy verify karegi. Main khud refund approve nahi kar sakta.',
  },
  {
    keywords: [
      'contact',
      'phone number',
      'call',
      'support team',
      'customer care',
      'customer support',
      'talk to human',
      'human support',
      'agent',
    ],
    answer: `Aap support team se seedha baat kar sakte hain. 💬\n\nWhatsApp: ${WHATSAPP_DISPLAY}`,
  },
  {
    keywords: ['other problem', 'other help', 'something else'],
    answer:
      'Theek hai! Apni problem ek-do line mein likh dijiye, main dekhta hoon. Ya seedha WhatsApp par team se baat kar sakte hain.',
  },
];

const FALLBACK_SUGGESTIONS: Suggestion[] = [
  { label: 'Courses', message: 'Available courses dikhao' },
  { label: 'Payment problem', message: 'Payment problem hai' },
  { label: 'Login problem', message: 'Login problem hai' },
];

const QUICK_ACTIONS = [
  { label: 'Courses', icon: BookOpen, message: 'Mujhe courses ke baare mein help chahiye.' },
  { label: 'Payment', icon: CreditCard, message: 'Mujhe payment related problem hai.' },
  { label: 'Login', icon: UserRound, message: 'Mujhe login karne mein problem ho rahi hai.' },
  { label: 'Video', icon: Video, message: 'Mera video play nahi ho raha.' },
  { label: 'Certificate', icon: Award, message: 'Mujhe certificate related help chahiye.' },
  { label: 'Any help', icon: HelpCircle, message: 'Mujhe kisi other problem mein help chahiye.' },
];

/* -------------------------------------------------------------------------- */
/*  Matching logic                                                             */
/* -------------------------------------------------------------------------- */

const getTime = () =>
  new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const FAQ_INDEX = FAQS.map(faq => ({
  faq,
  keys: faq.keywords.map(normalizeText),
}));

const GREETING_KEYS = GREETING_WORDS.map(normalizeText);

function matches(key: string, normalized: string, words: string[]): number {
  if (key.includes(' ')) {
    return normalized.includes(key) ? 3 : 0;
  }
  if (words.includes(key)) return 2;

  // "payments" -> "payment", "videos" -> "video"
  const fuzzy = words.some(
    word => word.length > 3 && key.length > 3 && (word.startsWith(key) || key.startsWith(word))
  );
  return fuzzy ? 2 : 0;
}

type BotReply = { text: string; actions: Action[]; suggestions: Suggestion[] };

function getBotResponse(message: string): BotReply {
  const normalized = normalizeText(message);
  const words = normalized.split(' ');

  let best: FAQ | null = null;
  let bestScore = 0;

  for (const { faq, keys } of FAQ_INDEX) {
    let score = 0;
    for (const key of keys) score += matches(key, normalized, words);
    if (score > bestScore) {
      bestScore = score;
      best = faq;
    }
  }

  const whatsappAction: Action = {
    label: 'WhatsApp par baat karein',
    href: whatsappUrl(message),
    external: true,
    kind: 'whatsapp',
  };

  if (best && bestScore >= 2) {
    const actions = (best.actions ?? []).map(key => ACTION_MAP[key]);
    return {
      text: best.answer,
      actions,
      suggestions: best.suggestions ?? [],
    };
  }

  const isGreeting = GREETING_KEYS.some(key => matches(key, normalized, words) > 0);
  if (isGreeting) {
    return { text: GREETING_TEXT, actions: [], suggestions: FALLBACK_SUGGESTIONS };
  }

  return {
    text: 'Sorry, main yeh poori tarah samajh nahi paaya. 🤔\n\nAap kisi aur tarah se likh kar dekhein, ya neeche se topic chunein. Team se seedha baat karna ho toh WhatsApp use karein.',
    actions: [whatsappAction],
    suggestions: FALLBACK_SUGGESTIONS,
  };
}

/* -------------------------------------------------------------------------- */
/*  Small components                                                           */
/* -------------------------------------------------------------------------- */

function ActionButton({ action }: { action: Action }) {
  const base =
    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-1';

  if (action.external) {
    return (
      <a
        href={action.href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} bg-[#E7F8EE] text-[#157A40] hover:bg-[#D3F2E0]`}
      >
        <FaWhatsapp size={14} />
        {action.label}
      </a>
    );
  }

  return (
    <Link href={action.href} className={`${base} bg-violet-700 text-white hover:bg-violet-800`}>
      {action.label}
      <ArrowRight size={13} />
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main component                                                             */
/* -------------------------------------------------------------------------- */

export default function FloatingContact() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showTeaser, setShowTeaser] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messageIdRef = useRef(0);
  const replyTimerRef = useRef<number | null>(null);

  const hasUserMessage = messages.some(m => m.sender === 'user');
  const lastMessage = messages[messages.length - 1];

  const lastUserMessage = [...messages].reverse().find(m => m.sender === 'user')?.text;

  const footerWhatsappUrl = whatsappUrl(
    lastUserMessage || 'I need help with your courses and services.'
  );

  /* ---- Restore saved chat + schedule teaser (client only) ---- */
  useEffect(() => {
    let restored: Message[] | null = null;

    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) restored = parsed;
      }
    } catch {
      /* ignore */
    }

    const initial: Message[] = restored ?? [
      { id: 1, sender: 'bot', text: WELCOME_TEXT, time: getTime() },
    ];

    messageIdRef.current = Math.max(...initial.map(m => m.id));
    setMessages(initial);

    let teaserTimer: number | undefined;
    try {
      if (!sessionStorage.getItem(TEASER_KEY)) {
        teaserTimer = window.setTimeout(() => setShowTeaser(true), 6000);
      }
    } catch {
      /* ignore */
    }

    return () => {
      if (teaserTimer) window.clearTimeout(teaserTimer);
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  /* ---- Save chat ---- */
  useEffect(() => {
    if (messages.length === 0) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* ignore */
    }
  }, [messages]);

  /* ---- Auto scroll ---- */
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping, isOpen]);

  /* ---- Escape to close ---- */
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  /* ---- Focus input on desktop only (mobile keyboard na khule) ---- */
  useEffect(() => {
    if (!isOpen) return;
    if (!window.matchMedia('(min-width: 640px)').matches) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 250);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const dismissTeaser = () => {
    setShowTeaser(false);
    try {
      sessionStorage.setItem(TEASER_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  const toggleOpen = () => {
    dismissTeaser();
    setIsOpen(previous => !previous);
  };

  const addMessage = (
    text: string,
    sender: 'bot' | 'user',
    extra?: Pick<Message, 'actions' | 'suggestions'>
  ) => {
    messageIdRef.current += 1;
    const id = messageIdRef.current;
    setMessages(previous => [...previous, { id, sender, text, time: getTime(), ...extra }]);
  };

  const handleSend = (customMessage?: string, label?: string) => {
    const text = (customMessage ?? input).trim();
    if (!text || isTyping) return;

    addMessage(label ?? text, 'user');
    setInput('');
    setIsTyping(true);

    const reply = getBotResponse(text);
    const delay = Math.min(500 + reply.text.length * 3, 1300);

    replyTimerRef.current = window.setTimeout(() => {
      addMessage(reply.text, 'bot', {
        actions: reply.actions,
        suggestions: reply.suggestions,
      });
      setIsTyping(false);
      replyTimerRef.current = null;
    }, delay);
  };

  const handleReset = () => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    messageIdRef.current = 1;
    setMessages([{ id: 1, sender: 'bot', text: WELCOME_TEXT, time: getTime() }]);
    setInput('');
    setIsTyping(false);
  };

  const showWelcomeGrid = messages.length === 1 && !isTyping;
  const showQuickRow = hasUserMessage;

  return (
    <div className="pointer-events-none fixed right-3 bottom-4 z-[9999] flex flex-col items-end gap-3 sm:right-7 sm:bottom-7">
      {/* ------------------------------ Chat window ------------------------------ */}
      <div
        role="dialog"
        aria-label="UpSkills support chat"
        aria-hidden={!isOpen}
        className={`flex h-[min(640px,calc(100dvh-110px))] w-[calc(100vw-24px)] max-w-[370px] origin-bottom-right flex-col overflow-hidden rounded-2xl bg-white shadow-2xl shadow-gray-900/20 transition-all duration-200 ${
          isOpen
            ? 'pointer-events-auto visible translate-y-0 scale-100 opacity-100'
            : 'invisible translate-y-4 scale-95 opacity-0'
        } `}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 bg-gradient-to-r from-violet-700 to-purple-600 px-4 py-3 text-white">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
            <Bot size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] leading-tight font-bold">UpSkills Support</h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-violet-100">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              Online
            </p>
          </div>

          <button
            onClick={handleReset}
            title="Nayi chat"
            aria-label="Nayi chat shuru karein"
            className="rounded-full p-2 transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <RotateCcw size={17} />
          </button>
          <button
            onClick={() => setIsOpen(false)}
            title="Band karein"
            aria-label="Chat band karein"
            className="rounded-full p-2 transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <X size={19} />
          </button>
        </div>

        {/* Messages */}
        <div
          role="log"
          aria-live="polite"
          className="no-scrollbar flex-1 space-y-4 overflow-y-auto bg-[#F6F5FA] p-4"
        >
          {messages.map(message => {
            const isUser = message.sender === 'user';
            const isLast = message.id === lastMessage?.id;

            return (
              <div key={message.id} className={isUser ? 'flex justify-end' : 'flex gap-2'}>
                {!isUser && (
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                    <Bot size={17} />
                  </div>
                )}

                <div className={`max-w-[85%] min-w-0 ${isUser ? '' : 'flex-1'}`}>
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 shadow-sm ${
                      isUser
                        ? 'rounded-br-sm bg-violet-700 text-white'
                        : 'inline-block rounded-bl-sm border border-gray-100 bg-white text-gray-800'
                    }`}
                  >
                    <p className="text-[14px] leading-relaxed break-words whitespace-pre-line">
                      {message.text}
                    </p>
                    <p
                      className={`mt-1.5 text-right text-[10px] ${
                        isUser ? 'text-violet-200' : 'text-gray-400'
                      }`}
                    >
                      {message.time}
                    </p>
                  </div>

                  {/* Action buttons */}
                  {!isUser && message.actions && message.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {message.actions.map(action => (
                        <ActionButton key={action.label} action={action} />
                      ))}
                    </div>
                  )}

                  {/* Follow-up suggestions (sirf latest message ke liye) */}
                  {!isUser &&
                    isLast &&
                    !isTyping &&
                    message.suggestions &&
                    message.suggestions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {message.suggestions.map(s => (
                          <button
                            key={s.label}
                            onClick={() => handleSend(s.message, s.label)}
                            className="rounded-full border border-violet-200 bg-white px-3.5 py-2 text-xs font-medium text-violet-800 transition hover:border-violet-400 hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none"
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            );
          })}

          {/* Welcome topic grid */}
          {showWelcomeGrid && (
            <div className="grid grid-cols-2 gap-2 pr-3 pl-10">
              {QUICK_ACTIONS.map(action => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    onClick={() => handleSend(action.message, action.label)}
                    className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-left text-[12px] font-semibold text-gray-700 transition hover:border-violet-300 hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none"
                  >
                    <Icon size={16} className="shrink-0 text-violet-700" />
                    {action.label}
                  </button>
                );
              })}
            </div>
          )}

          {isTyping && (
            <div className="flex items-center gap-2" aria-label="Assistant typing">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                <Bot size={17} />
              </div>
              <div className="flex gap-1 rounded-2xl rounded-bl-sm border border-gray-100 bg-white px-4 py-3 shadow-sm">
                <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400 [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400 [animation-delay:300ms]" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom area */}
        <div className="shrink-0 border-t border-gray-100 bg-white">
          {/* Compact topic row (welcome grid ke baad) */}
          {showQuickRow && (
            <div className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-3 pt-3 [&::-webkit-scrollbar]:hidden">
              {QUICK_ACTIONS.map(action => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    disabled={isTyping}
                    onClick={() => handleSend(action.message, action.label)}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:border-violet-300 hover:bg-violet-50 disabled:opacity-50"
                  >
                    <Icon size={14} className="text-violet-700" />
                    {action.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="p-3">
            <form
              onSubmit={event => {
                event.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 p-1 pl-4 focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-100"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={event => setInput(event.target.value)}
                placeholder="Type your question here.."
                maxLength={500}
                enterKeyHint="send"
                className="min-w-0 flex-1 bg-transparent text-[16px] text-gray-800 outline-none placeholder:text-gray-400 sm:text-sm"
                aria-label="Apna sawaal likhein"
              />

              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                aria-label="Message bhejein"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-700 text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={17} />
              </button>
            </form>

            <a
              href={footerWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 flex items-center justify-center gap-2 rounded-full border border-green-100 bg-[#F0FBF4] py-2 text-[12px] font-bold text-[#168447] transition hover:bg-[#E1F7E9]"
            >
              <FaWhatsapp size={18} />
              Chat with us on WhatsApp
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>

      {/* ------------------------------ Teaser bubble ------------------------------ */}
      {showTeaser && !isOpen && (
        <div className="pointer-events-auto relative max-w-[240px] rounded-2xl rounded-br-sm border border-gray-200 bg-white py-3 pr-8 pl-4 shadow-lg">
          <button onClick={toggleOpen} className="text-left text-sm font-medium text-gray-800">
            Koi sawaal hai? Main madad ke liye yahin hoon 👋
          </button>
          <button
            onClick={dismissTeaser}
            aria-label="Band karein"
            className="absolute top-2 right-2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ------------------------------ Floating button ------------------------------ */}
      <button
        onClick={toggleOpen}
        aria-label={isOpen ? 'Support chat band karein' : 'Support chat kholein'}
        aria-expanded={isOpen}
        className="pointer-events-auto relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-violet-700 to-purple-600 text-white shadow-lg shadow-violet-900/30 transition hover:scale-105 hover:bg-violet-800 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95"
      >
        {isOpen ? <X size={28} className="transition-transform duration-300" /> : <Bot size={26} />}
      </button>
    </div>
  );
}
