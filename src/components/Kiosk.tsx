import React, { useEffect, useRef, useState } from 'react';
import Keypad from './Keypad';
import HalloweenDecor from './HalloweenDecor';
import ThanksgivingDecor from './ThanksgivingDecor';
import ChristmasDecor from './ChristmasDecor';
import NewYearDecor from './NewYearDecor';
import { ValentinesDecor, StPatricksDecor, EasterDecor, CincoDeMayoDecor, FourthOfJulyDecor } from './SeasonalDecor';
import PWAInstaller from './PWAInstaller';
import { STATUS_META, statusFromAction, fmtClock, fmtDuration, parseRecordTime, todayIso, initials, pstNow, syncClock } from '../lib/time';
import { prepareAvatar } from '../lib/image';

type MessageType = 'success' | 'error' | 'warning' | 'info';

export type ThemePref = 'auto' | 'classic';

interface KioskProps {
  theme: string;          // theme actually shown
  siteTheme: string;      // holiday theme picked by admins
  themePref: ThemePref;   // this device's choice
  onThemePrefChange: (pref: ThemePref) => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  showMessage: (text: string, type: MessageType) => void;
}

interface Employee {
  name: string;
  action: string | null;
  since: number | null;
  todayWorked: number;
  firstIn: number | null;
  avatarUrl: string | null;
  lateAfter: number;
  week: { worked: number; itIssue: number; daysWorked: number; lateDays: number } | null;
}

// Which action may follow the employee's last action (null = no records yet)
const VALID_AFTER: { [action: string]: (string | null)[] } = {
  ClockIn: ['ClockOut', 'Absent', null],
  ClockOut: ['ClockIn', 'EndBreak', 'EndRestroom', 'EndLunch', 'EndItIssue', 'EndMeeting'],
  StartBreak: ['ClockIn', 'EndRestroom', 'EndLunch', 'EndItIssue', 'EndMeeting'],
  EndBreak: ['StartBreak'],
  StartRestroom: ['ClockIn', 'EndBreak', 'EndRestroom', 'EndLunch', 'EndItIssue', 'EndMeeting'],
  EndRestroom: ['StartRestroom'],
  StartLunch: ['ClockIn', 'EndBreak', 'EndRestroom', 'EndItIssue', 'EndMeeting'],
  EndLunch: ['StartLunch'],
  StartItIssue: ['ClockIn', 'EndBreak', 'EndRestroom', 'EndLunch', 'EndMeeting'],
  EndItIssue: ['StartItIssue'],
  StartMeeting: ['ClockIn', 'EndBreak', 'EndRestroom', 'EndLunch', 'EndItIssue'],
  EndMeeting: ['StartMeeting']
};

// The single "resume" action for each paused state
const END_ACTION: { [start: string]: { action: string; label: string } } = {
  StartBreak: { action: 'EndBreak', label: '✅ End break' },
  StartLunch: { action: 'EndLunch', label: '✅ End lunch' },
  StartRestroom: { action: 'EndRestroom', label: '✅ Back from restroom' },
  StartItIssue: { action: 'EndItIssue', label: '✅ IT issue resolved' },
  StartMeeting: { action: 'EndMeeting', label: '✅ End meeting' }
};

const IT_REASONS = [
  { value: 'Internet', icon: '📶' },
  { value: 'Dialer', icon: '☎️' },
  { value: 'Headset', icon: '🎧' },
  { value: 'PC', icon: '🖥️' },
  { value: 'Power outage', icon: '🔌' },
  { value: 'Other', icon: '❓' }
];

const SECONDARY_ACTIONS = [
  { action: 'StartBreak', label: 'Break', icon: '☕' },
  { action: 'StartLunch', label: 'Lunch', icon: '🍔' },
  { action: 'StartRestroom', label: 'Restroom', icon: '🚻' },
  { action: 'StartMeeting', label: 'Meeting', icon: '📊' },
  { action: 'StartItIssue', label: 'IT issue', icon: '💻' }
];

const EARLIEST_CLOCK_IN = 5 * 60 + 45; // 5:45 AM PST
const LATEST_CLOCK_IN = 16 * 60;       // 4:00 PM PST
const DEFAULT_LATE_AFTER = 7 * 60 + 10; // fallback; the server sends each agent's team rule

const todayKey = () => {
  const [y, m, d] = todayIso().split('-');
  return `${m}/${d}/${y}`;
};


// Days from today (Pacific) until the given month/day this year
const daysUntil = (month: number, day: number): number => {
  const now = pstNow();
  const target = new Date(now.getFullYear(), month, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
};

// New Year's Day that is coming up (or today, on January 1)
const daysUntilNewYear = (): number => {
  const now = pstNow();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(now.getFullYear() + (now.getMonth() === 0 ? 0 : 1), 0, 1);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
};
// The year being celebrated: next year in December, this year in January onward
const newYear = (): number => pstNow().getFullYear() + (pstNow().getMonth() === 11 ? 1 : 0);

// Days until a holiday's next date: this year's, or next year's once this
// year's is more than a week past. dateFor gives [month (0-11), day] for a year.
const daysUntilNext = (dateFor: (year: number) => [number, number]): number => {
  const now = pstNow();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysTo = (year: number) => {
    const [m, d] = dateFor(year);
    return Math.round((new Date(year, m, d).getTime() - today.getTime()) / 86400000);
  };
  const days = daysTo(now.getFullYear());
  return days < -7 ? daysTo(now.getFullYear() + 1) : days;
};

// Easter Sunday (Western), anonymous Gregorian algorithm
const easterDate = (y: number): [number, number] => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return [Math.floor(n / 31) - 1, (n % 31) + 1];
};

const countdown = (days: number, name: string, icon: string, tomorrow: string, today: string, after: string): string =>
  days > 1 ? `${days} days until ${name} ${icon}` : days === 1 ? tomorrow : days === 0 ? today : after;

// US Thanksgiving: the fourth Thursday of November
const thanksgivingDay = (): number => {
  const firstWeekday = new Date(pstNow().getFullYear(), 10, 1).getDay();
  return 1 + ((4 - firstWeekday + 7) % 7) + 21;
};

interface Holiday {
  name: string;
  icon: string;
  hello: string;
  clockIn: string;
  clockOut: string;
  title: string;
  subtitle: () => string;
  messages: (at: string, name: string) => { [action: string]: string };
  Decor: React.FC;
}

const HOLIDAYS: { [theme: string]: Holiday } = {
  halloween: {
    name: 'Halloween',
    icon: '🎃',
    hello: 'Boo! Welcome,',
    clockIn: '🎃 Clock in',
    clockOut: '👻 Clock out for the day',
    title: 'Happy Halloween',
    subtitle: () => {
      const days = daysUntil(9, 31);
      return days > 1 ? `${days} days until Halloween 🎃` : days === 1 ? 'Halloween is tomorrow! 🦇' : days === 0 ? 'Trick or treat! 👻' : 'Thanks for a spooky season 👻';
    },
    messages: (at, name) => ({
      ClockIn: `🎃 Clocked in at ${at}. Have a spooktacular shift, ${name}!`,
      ClockOut: `👻 Clocked out at ${at}. Great work, ${name}. Rest up!`,
      StartLunch: `🍬 Enjoy your lunch, ${name}. No tricks, just treats!`,
      StartBreak: `🦇 Break started at ${at}. Back soon!`
    }),
    Decor: HalloweenDecor
  },
  thanksgiving: {
    name: 'Thanksgiving',
    icon: '🦃',
    hello: 'Happy Thanksgiving,',
    clockIn: '🦃 Clock in',
    clockOut: '🍂 Clock out for the day',
    title: 'Happy Thanksgiving',
    subtitle: () => {
      const days = daysUntil(10, thanksgivingDay());
      return days > 1 ? `${days} days until Thanksgiving 🦃` : days === 1 ? 'Thanksgiving is tomorrow! 🥧' : days === 0 ? 'Happy Thanksgiving! 🦃' : 'Grateful for you, every day 🍂';
    },
    messages: (at, name) => ({
      ClockIn: `🦃 Clocked in at ${at}. We're thankful for you, ${name}!`,
      ClockOut: `🍂 Clocked out at ${at}. Thanks for all your hard work, ${name}!`,
      StartLunch: `🥧 Enjoy your lunch, ${name}. Save room for pie!`,
      StartBreak: `☕ Break started at ${at}. Back soon!`
    }),
    Decor: ThanksgivingDecor
  },
  christmas: {
    name: 'Christmas',
    icon: '🎄',
    hello: 'Merry Christmas,',
    clockIn: '🎄 Clock in',
    clockOut: '🎁 Clock out for the day',
    title: 'Merry Christmas',
    subtitle: () => {
      const days = daysUntil(11, 25);
      return days > 1 ? `${days} days until Christmas 🎄` : days === 1 ? 'Christmas Eve! 🎅' : days === 0 ? 'Merry Christmas! 🎁' : 'Happy holidays from all of us ❄️';
    },
    messages: (at, name) => ({
      ClockIn: `🎄 Clocked in at ${at}. Have a jolly shift, ${name}!`,
      ClockOut: `🎁 Clocked out at ${at}. Thanks for all you do, ${name}!`,
      StartLunch: `🍪 Enjoy your lunch, ${name}. Cookies count as a food group!`,
      StartBreak: `☕ Break started at ${at}. Grab some cocoa!`
    }),
    Decor: ChristmasDecor
  },
  newyear: {
    name: 'New Year',
    icon: '🎆',
    hello: 'Happy New Year,',
    clockIn: '🎆 Clock in',
    clockOut: '🥂 Clock out for the day',
    get title() { return `Happy New Year ${newYear()}`; },
    subtitle: () => {
      const days = daysUntilNewYear();
      return days > 1 ? `${days} days until ${newYear()} 🎆` : days === 1 ? "It's New Year's Eve! 🥂" : days === 0 ? 'Happy New Year! 🎉' : 'Here’s to a great year ✨';
    },
    messages: (at, name) => ({
      ClockIn: `🎆 Clocked in at ${at}. Here's to a great year, ${name}!`,
      ClockOut: `🥂 Clocked out at ${at}. Cheers to your hard work, ${name}!`,
      StartLunch: `🍽️ Enjoy your lunch, ${name}!`,
      StartBreak: `✨ Break started at ${at}. Back soon!`
    }),
    Decor: NewYearDecor
  },
  valentines: {
    name: 'Valentine’s Day',
    icon: '💝',
    hello: 'Happy Valentine’s,',
    clockIn: '💖 Clock in',
    clockOut: '💌 Clock out for the day',
    title: 'Happy Valentine’s Day',
    subtitle: () => countdown(daysUntilNext(() => [1, 14]), 'Valentine’s Day', '💘', 'Valentine’s Day is tomorrow! 💘', 'Happy Valentine’s Day! 💝', 'Spread the love all year 💕'),
    messages: (at, name) => ({
      ClockIn: `💖 Clocked in at ${at}. We love having you on the team, ${name}!`,
      ClockOut: `💌 Clocked out at ${at}. Thanks for all the heart you put in, ${name}!`,
      StartLunch: `🍫 Enjoy your lunch, ${name}. Chocolate counts!`,
      StartBreak: `💕 Break started at ${at}. Back soon!`
    }),
    Decor: ValentinesDecor
  },
  stpatricks: {
    name: 'St. Patrick’s Day',
    icon: '☘️',
    hello: 'Top o’ the morning,',
    clockIn: '☘️ Clock in',
    clockOut: '🌈 Clock out for the day',
    title: 'Happy St. Patrick’s Day',
    subtitle: () => countdown(daysUntilNext(() => [2, 17]), 'St. Patrick’s Day', '☘️', 'St. Patrick’s Day is tomorrow! 🍀', 'Happy St. Patrick’s Day! ☘️', 'May your luck last all year 🍀'),
    messages: (at, name) => ({
      ClockIn: `☘️ Clocked in at ${at}. Lucky to have you, ${name}!`,
      ClockOut: `🌈 Clocked out at ${at}. Go find that pot of gold, ${name}!`,
      StartLunch: `🍀 Enjoy your lunch, ${name}!`,
      StartBreak: `☘️ Break started at ${at}. Back soon!`
    }),
    Decor: StPatricksDecor
  },
  easter: {
    name: 'Easter',
    icon: '🐣',
    hello: 'Happy Easter,',
    clockIn: '🐣 Clock in',
    clockOut: '🌷 Clock out for the day',
    title: 'Happy Easter',
    subtitle: () => countdown(daysUntilNext(easterDate), 'Easter', '🐣', 'Easter is tomorrow! 🐰', 'Happy Easter! 🐣', 'Happy spring! 🌷'),
    messages: (at, name) => ({
      ClockIn: `🐣 Clocked in at ${at}. Have an egg-cellent shift, ${name}!`,
      ClockOut: `🌷 Clocked out at ${at}. Hoppy trails, ${name}!`,
      StartLunch: `🥕 Enjoy your lunch, ${name}!`,
      StartBreak: `🐰 Break started at ${at}. Hop back soon!`
    }),
    Decor: EasterDecor
  },
  cincodemayo: {
    name: 'Cinco de Mayo',
    icon: '🌵',
    hello: '¡Feliz Cinco de Mayo,',
    clockIn: '🎉 Clock in',
    clockOut: '🌵 Clock out for the day',
    title: '¡Feliz Cinco de Mayo!',
    subtitle: () => countdown(daysUntilNext(() => [4, 5]), 'Cinco de Mayo', '🎉', '¡Mañana es Cinco de Mayo! 🎉', '¡Feliz Cinco de Mayo! 🌮', '¡Gracias por todo! 🌵'),
    messages: (at, name) => ({
      ClockIn: `🎉 Clocked in at ${at}. ¡Vamos, ${name}!`,
      ClockOut: `🌵 Clocked out at ${at}. ¡Gracias, ${name}!`,
      StartLunch: `🌮 Enjoy your lunch, ${name}. ¡Buen provecho!`,
      StartBreak: `🎉 Break started at ${at}. Back soon!`
    }),
    Decor: CincoDeMayoDecor
  },
  july4: {
    name: 'Fourth of July',
    icon: '🎇',
    hello: 'Happy 4th,',
    clockIn: '🎇 Clock in',
    clockOut: '⭐ Clock out for the day',
    title: 'Happy 4th of July',
    subtitle: () => countdown(daysUntilNext(() => [6, 4]), 'the 4th of July', '🎆', 'The 4th is tomorrow! 🎇', 'Happy 4th of July! 🎆', 'Hope you had a stellar 4th ⭐'),
    messages: (at, name) => ({
      ClockIn: `🎇 Clocked in at ${at}. Have a stellar shift, ${name}!`,
      ClockOut: `⭐ Clocked out at ${at}. Enjoy the fireworks, ${name}!`,
      StartLunch: `🌭 Enjoy your lunch, ${name}!`,
      StartBreak: `🎆 Break started at ${at}. Back soon!`
    }),
    Decor: FourthOfJulyDecor
  }
};

const successText = (action: string, name: string, time: string, holiday?: Holiday): string => {
  const at = fmtClock(parseRecordTime(time)?.minutes);
  const normal: { [a: string]: string } = {
    ClockIn: `Clocked in at ${at}. Have a great shift, ${name}!`,
    ClockOut: `Clocked out at ${at}. Great work today, ${name}!`,
    StartLunch: `Lunch started at ${at}. Enjoy!`,
    StartBreak: `Break started at ${at}.`
  };
  return holiday?.messages(at, name)[action] || normal[action] || `Recorded at ${at}.`;
};

const Kiosk: React.FC<KioskProps> = ({ theme, siteTheme, themePref, onThemePrefChange, isAdmin, onOpenAdmin, showMessage }) => {
  const [pin, setPin] = useState('');
  const [rememberPin, setRememberPin] = useState(false);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [lookupState, setLookupState] = useState<'idle' | 'loading' | 'notFound'>('idle');
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(pstNow());
  const [shake, setShake] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [itPicker, setItPicker] = useState(false);
  const [itReason, setItReason] = useState('');
  const [itDetails, setItDetails] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const themePrefRef = useRef(themePref);
  themePrefRef.current = themePref;
  const holiday: Holiday | undefined = HOLIDAYS[theme];

  useEffect(() => {
    const timer = setInterval(() => setClock(pstNow()), 1000);
    // Use the server's clock in case this PC's time or time zone is wrong
    syncClock().then(() => setClock(pstNow()));
    const sync = setInterval(syncClock, 10 * 60 * 1000);
    return () => { clearInterval(timer); clearInterval(sync); };
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('rememberedPin');
      if (saved) {
        setPin(saved);
        setRememberPin(true);
      }
    } catch { /* storage unavailable */ }
    containerRef.current?.focus();
  }, []);

  // Look up the employee as soon as 4 digits are entered
  useEffect(() => {
    if (pin.length !== 4) {
      setEmployee(null);
      // Keep the "not recognized" hint after a wrong PIN until they start retyping
      setLookupState(prev => (prev === 'notFound' && pin.length === 0 ? prev : 'idle'));
      return;
    }
    let cancelled = false;
    setLookupState('loading');
    fetch('/employee-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    })
      .then(async (response) => {
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setEmployee(null);
          setLookupState('notFound');
          showMessage(response.status === 404 ? 'PIN not found. Please try again.' : data.error, 'error');
          triggerShake();
          // Clear the digits so they can retype from scratch, and forget a saved PIN that no longer works
          setTimeout(() => { if (!cancelled) setPin(''); }, 600);
          setRememberPin(false);
          try { localStorage.removeItem('rememberedPin'); } catch { /* ignore */ }
          return;
        }
        const last = parseRecordTime(data.time);
        setEmployee({
          name: data.name,
          action: data.action,
          since: last && last.dateKey === todayKey() ? last.minutes : null,
          todayWorked: data.today?.worked || 0,
          firstIn: data.today?.firstIn ?? null,
          lateAfter: data.lateAfter ?? DEFAULT_LATE_AFTER,
          week: data.week || null,
          avatarUrl: data.avatarUrl || null
        });
        setLookupState('idle');
        // The agent's saved theme choice follows them to any device. If they never
        // chose one but turned the holiday theme off here, remember that for them.
        if (data.themePref) {
          if (data.themePref !== themePrefRef.current) onThemePrefChange(data.themePref);
        } else if (themePrefRef.current === 'classic') {
          savePref('classic');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLookupState('idle');
          showMessage('Connection problem. Please try again.', 'error');
        }
      });
    return () => { cancelled = true; };
  }, [pin]);

  const savePref = (pref: ThemePref) => {
    fetch('/me/preferences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin, themePref: pref })
    }).catch(() => { /* device setting still applies */ });
  };

  const toggleTheme = () => {
    const next: ThemePref = themePref === 'classic' ? 'auto' : 'classic';
    onThemePrefChange(next);
    if (employee) savePref(next);
    showMessage(next === 'classic'
      ? 'Holiday theme turned off. Showing the standard look.'
      : `${HOLIDAYS[siteTheme]?.name || 'Holiday'} theme turned on.`, 'info');
  };

  const uploadPhoto = async (file: File | undefined) => {
    if (!file || !employee) return;
    setUploading(true);
    try {
      const image = await prepareAvatar(file);
      const response = await fetch('/me/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, image })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload failed');
      setEmployee({ ...employee, avatarUrl: data.avatarUrl });
      showMessage('Profile photo saved. It will show on your Discord clock-ins.', 'success');
    } catch (error: any) {
      showMessage(error.message, 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removePhoto = async () => {
    if (!employee || !window.confirm('Remove your profile photo?')) return;
    try {
      const response = await fetch('/me/avatar/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Could not remove photo');
      setEmployee({ ...employee, avatarUrl: null });
      showMessage('Profile photo removed', 'info');
    } catch (error: any) {
      showMessage(error.message, 'error');
    }
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const pressKey = (key: string) => {
    if (pin.length < 4) setPin(pin + key);
  };
  const backspace = () => setPin(pin.slice(0, -1));
  const clearPin = () => {
    setPin('');
    setRememberPin(false);
    try { localStorage.removeItem('rememberedPin'); } catch { /* ignore */ }
  };

  const status = statusFromAction(employee?.action);
  const isWorking = status === 'working';
  const isPaused = !!(employee?.action && END_ACTION[employee.action]);
  const canClockIn = !employee?.action || employee.action === 'ClockOut' || employee.action === 'Absent';

  const record = async (action: string, extra: { reason?: string; details?: string } = {}) => {
    // IT issues ask what's wrong first
    if (action === 'StartItIssue' && !extra.reason) {
      if (!employee || busy) return;
      if (!VALID_AFTER[action]?.includes(employee.action)) {
        showMessage(`You can't do that right now (current status: ${STATUS_META[status].label}).`, 'error');
        return;
      }
      setItReason('');
      setItDetails('');
      setItPicker(true);
      return;
    }
    if (!employee || busy) {
      if (pin.length < 4) triggerShake();
      return;
    }
    if (!VALID_AFTER[action]?.includes(employee.action)) {
      showMessage(`You can't do that right now (current status: ${STATUS_META[status].label}).`, 'error');
      return;
    }
    if (action === 'ClockIn') {
      const now = pstNow();
      const minutes = now.getHours() * 60 + now.getMinutes();
      if (minutes < EARLIEST_CLOCK_IN) {
        showMessage('Clock-in opens at 5:45 AM Pacific.', 'error');
        return;
      }
      if (minutes >= LATEST_CLOCK_IN) {
        showMessage('Clock-in is closed after 4:00 PM Pacific.', 'error');
        return;
      }
      if (minutes > employee.lateAfter) {
        showMessage(`⚠️ Late clock-in recorded (after ${fmtClock(employee.lateAfter)}).`, 'warning');
      }
    }
    if (action === 'ClockOut' && !window.confirm(`Clock out for the day, ${employee.name}?`)) {
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/add-record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, action, ...extra })
      });
      const data = await response.json();
      if (!response.ok) {
        // Status changed elsewhere (e.g. another device) - resync
        if (data.lastAction !== undefined) {
          setEmployee({ ...employee, action: data.lastAction, since: null });
        }
        throw new Error(data.error || 'Could not record time');
      }
      const minutes = parseRecordTime(data.time)?.minutes ?? null;
      setEmployee({
        ...employee,
        action,
        since: minutes,
        firstIn: employee.firstIn ?? (action === 'ClockIn' ? minutes : null)
      });
      if (rememberPin) {
        try { localStorage.setItem('rememberedPin', pin); } catch { /* ignore */ }
      }
      showMessage(successText(action, employee.name, data.time, holiday), 'success');
    } catch (error: any) {
      showMessage(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  // Keyboard input works anywhere on the page (focus is lost when buttons re-render)
  const handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || document.querySelector('.login-overlay')) return;
    if (e.key === 'Enter' && target.tagName === 'BUTTON') return; // the button handles it
    if (itPicker) {
      if (e.key === 'Escape') setItPicker(false);
      return;
    }
    if (/^[0-9]$/.test(e.key)) pressKey(e.key);
    else if (e.key === 'Backspace' || e.key === 'Delete') backspace();
    else if (e.key === 'Escape') clearPin();
    else if (e.key === 'Enter' && employee) {
      if (canClockIn) record('ClockIn');
      else if (isPaused) record(END_ACTION[employee.action!].action);
    }
  };
  const keyHandler = useRef(handleKeyDown);
  keyHandler.current = handleKeyDown;
  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const nowMinutes = clock.getHours() * 60 + clock.getMinutes();
  const statusMeta = STATUS_META[status];

  return (
    <div className="kiosk" ref={containerRef} tabIndex={-1}>
      {holiday && <holiday.Decor />}

      <header className="kiosk-header">
        <img
          className="kiosk-logo"
          src="https://storage.googleapis.com/msgsndr/7AsSgaSl1IdPndNHqKfs/media/68e6dc19c4bd9e7a6d37de2b.png"
          alt="PowerHouze Group"
        />
        <div className="kiosk-clock">
          <div className="kiosk-time">
            {clock.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            <span className="kiosk-seconds">{String(clock.getSeconds()).padStart(2, '0')}</span>
          </div>
          <div className="kiosk-date">
            {clock.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · Pacific Time
          </div>
          {siteTheme !== 'default' && (
            <button
              className={`theme-toggle ${themePref === 'classic' ? 'off' : 'on'}`}
              onClick={toggleTheme}
              aria-pressed={themePref !== 'classic'}
              title="Turn the holiday theme on or off for you"
            >
              <span className="theme-toggle-track"><span className="theme-toggle-thumb" /></span>
              {HOLIDAYS[siteTheme]?.icon || '🎉'} {HOLIDAYS[siteTheme]?.name || 'Holiday'} theme
            </button>
          )}
        </div>
      </header>

      {holiday && (
        <div className="kiosk-holiday-banner">
          <span className="kiosk-holiday-title">{holiday.title}</span>
          <span className="kiosk-holiday-sub">{holiday.subtitle()}</span>
        </div>
      )}

      <main className="kiosk-main">
        <section className={`kiosk-card ${shake ? 'shake' : ''}`}>
          <div className="kiosk-greeting">
            {employee ? (
              <div className="kiosk-who">
                <button
                  className={`kiosk-avatar ${employee.avatarUrl ? 'has-photo' : ''}`}
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  title={employee.avatarUrl ? 'Change your photo' : 'Add a profile photo'}
                  aria-label={employee.avatarUrl ? 'Change your profile photo' : 'Add a profile photo'}
                >
                  {employee.avatarUrl
                    ? <img src={employee.avatarUrl} alt="" />
                    : <span className="kiosk-avatar-initials">{initials(employee.name)}</span>}
                  <span className="kiosk-avatar-badge">{uploading ? '…' : '📷'}</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => uploadPhoto(e.target.files?.[0])}
                />
                <div className="kiosk-who-text">
                  <span className="kiosk-hello">{holiday ? holiday.hello : 'Welcome,'}</span>
                  <span className="kiosk-name">{employee.name}</span>
                  {!employee.avatarUrl && (
                    <button className="kiosk-photo-hint" onClick={() => fileRef.current?.click()} disabled={uploading}>
                      {uploading ? 'Uploading…' : 'Add a photo so the team knows it’s you'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <span className="kiosk-hello">Time clock</span>
                <span className="kiosk-name">Enter your PIN</span>
              </>
            )}
          </div>

          <div className="pin-boxes" aria-label={`PIN, ${pin.length} of 4 digits entered`}>
            {[0, 1, 2, 3].map(i => (
              <span key={i} className={`pin-box ${i < pin.length ? 'filled' : ''} ${i === pin.length ? 'active' : ''}`}>
                {i < pin.length ? '•' : ''}
              </span>
            ))}
          </div>

          {lookupState === 'loading' && <div className="kiosk-hint">Looking you up…</div>}
          {lookupState === 'notFound' && <div className="kiosk-hint kiosk-hint-error">PIN not recognized. Please type it again.</div>}
          {!employee && lookupState === 'idle' && (
            <div className="kiosk-hint">Type your 4-digit PIN on the keypad or keyboard</div>
          )}

          {employee && (
            <>
              <div className={`status-chip tone-${statusMeta.tone}`}>
                <span>{statusMeta.icon}</span>
                <span>{statusMeta.label}</span>
                {employee.since !== null && status !== 'notIn' && (
                  <span className="status-chip-since">
                    since {fmtClock(employee.since)}
                    {status !== 'done' && status !== 'absent' && ` · ${fmtDuration(Math.max(0, nowMinutes - employee.since))}`}
                  </span>
                )}
              </div>

              {employee.firstIn !== null && (
                <div className="kiosk-today">
                  In at <strong>{fmtClock(employee.firstIn)}</strong>
                  {employee.todayWorked > 0 && <> · <strong>{fmtDuration(employee.todayWorked)}</strong> on the clock today</>}
                </div>
              )}

              {employee.week && employee.week.daysWorked > 0 && (
                <div className="kiosk-week" title="For your reference only. Pay is based on dialer login time.">
                  <div className="kiosk-week-title">This week <span>Mon – today · reference only</span></div>
                  <div className="kiosk-week-stats">
                    <div><strong>{fmtDuration(employee.week.worked)}</strong><span>on the clock</span></div>
                    <div><strong>{employee.week.daysWorked}</strong><span>{employee.week.daysWorked === 1 ? 'day' : 'days'}</span></div>
                    <div><strong>{fmtDuration(employee.week.itIssue)}</strong><span>IT issues</span></div>
                  </div>
                </div>
              )}

              {canClockIn && (
                <button className="kiosk-primary" disabled={busy} onClick={() => record('ClockIn')}>
                  {holiday ? holiday.clockIn : '⚡ Clock in'}
                </button>
              )}

              {isPaused && (
                <button className="kiosk-primary kiosk-primary-resume" disabled={busy} onClick={() => record(END_ACTION[employee.action!].action)}>
                  {END_ACTION[employee.action!].label}
                </button>
              )}

              {isWorking && (
                <>
                  <div className="kiosk-actions">
                    {SECONDARY_ACTIONS.map(a => (
                      <button key={a.action} className="kiosk-action" disabled={busy} onClick={() => record(a.action)}>
                        <span className="kiosk-action-icon">{a.icon}</span>
                        {a.label}
                      </button>
                    ))}
                  </div>
                  <button className="kiosk-clockout" disabled={busy} onClick={() => record('ClockOut')}>
                    {holiday ? holiday.clockOut : 'Clock out for the day'}
                  </button>
                </>
              )}
            </>
          )}

          <div className="kiosk-card-footer">
            <label className="kiosk-remember">
              <input
                type="checkbox"
                checked={rememberPin}
                disabled={pin.length !== 4}
                onChange={(e) => {
                  setRememberPin(e.target.checked);
                  try {
                    if (e.target.checked) localStorage.setItem('rememberedPin', pin);
                    else localStorage.removeItem('rememberedPin');
                  } catch { /* ignore */ }
                }}
              />
              Remember my PIN on this device
            </label>
            <span className="kiosk-footer-links">
              {employee?.avatarUrl && <button className="kiosk-link" onClick={removePhoto}>Remove photo</button>}
              {pin && <button className="kiosk-link" onClick={clearPin}>Not you? Clear</button>}
            </span>
          </div>
        </section>

        <section className="kiosk-keypad-wrap">
          <Keypad onKeyPress={pressKey} onBackspace={backspace} onClear={clearPin} />
        </section>
      </main>

      <footer className="kiosk-footer">
        <button className="kiosk-link" onClick={onOpenAdmin}>
          {isAdmin ? '← Back to admin portal' : '🔒 Admin'}
        </button>
      </footer>

      {itPicker && employee && (
        <div className="it-picker-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setItPicker(false)}>
          <div className="it-picker" role="dialog" aria-modal="true" aria-label="What is the IT issue?">
            <h3>💻 What's the IT issue?</h3>
            <p>Your team lead will see this.</p>
            <div className="it-reasons">
              {IT_REASONS.map(r => (
                <button
                  key={r.value}
                  type="button"
                  className={`it-reason ${itReason === r.value ? 'selected' : ''}`}
                  onClick={() => setItReason(r.value)}
                >
                  <span className="it-reason-icon">{r.icon}</span>
                  {r.value}
                </button>
              ))}
            </div>
            <input
              className="it-details"
              maxLength={200}
              value={itDetails}
              onChange={(e) => setItDetails(e.target.value)}
              placeholder={itReason === 'Other' ? 'Describe the issue (required)' : 'Add details (optional)'}
            />
            <div className="it-picker-actions">
              <button type="button" className="kiosk-link" onClick={() => setItPicker(false)}>Cancel</button>
              <button
                type="button"
                className="kiosk-primary"
                disabled={!itReason || (itReason === 'Other' && !itDetails.trim()) || busy}
                onClick={() => { setItPicker(false); record('StartItIssue', { reason: itReason, details: itDetails.trim() || undefined }); }}
              >
                Report IT issue
              </button>
            </div>
          </div>
        </div>
      )}

      {!isAdmin && <PWAInstaller />}
    </div>
  );
};

export default Kiosk;
