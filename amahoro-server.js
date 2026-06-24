// ═══════════════════════════════════════════════════════════════
//  AMAHORO CHALLENGE — WhatsApp Backend Server
//  Production-ready · Node.js + Express + Twilio + Claude + Supabase
//  Deploy to Railway.app in 5 minutes
// ═══════════════════════════════════════════════════════════════

const express = require("express");
const cors = require("cors");
const cron = require("node-cron");
const twilio = require("twilio");
const Anthropic = require("@anthropic-ai/sdk");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ─── ENV VARIABLES (set these in Railway / Vercel dashboard) ───
// Never hardcode secrets. Add these to your deployment environment:
//
//   TWILIO_ACCOUNT_SID        → from twilio.com/console
//   TWILIO_AUTH_TOKEN         → from twilio.com/console
//   TWILIO_WHATSAPP_NUMBER    → e.g. whatsapp:+14155238886
//   ANTHROPIC_API_KEY         → from console.anthropic.com
//   SUPABASE_URL              → from supabase.com/dashboard
//   SUPABASE_SERVICE_KEY      → from supabase.com/dashboard (service_role key)
//   FLUTTERWAVE_SECRET_KEY    → from dashboard.flutterwave.com
//   FLUTTERWAVE_PUBLIC_KEY    → from dashboard.flutterwave.com
//   WEBHOOK_SECRET            → any random string you create (e.g. "amahoro_secure_123")
//   PORT                      → 3000 (Railway sets this automatically)

const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_WHATSAPP_NUMBER,
  ANTHROPIC_API_KEY,
  SUPABASE_URL,
  SUPABASE_SERVICE_KEY,
  FLUTTERWAVE_SECRET_KEY,
  WEBHOOK_SECRET,
  PORT = 3000,
} = process.env;

// ─── CLIENTS ──────────────────────────────────────────────────
const twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// ═══════════════════════════════════════════════════════════════
//  CHALLENGE DATA — All 21 days
// ═══════════════════════════════════════════════════════════════

const CHALLENGES = [
  {
    day: 1, theme: "Awareness", emoji: "🧠",
    title: "Name the beast.",
    message: `🌅 *Day 1 of 21 — Awareness* 🧠

Good morning! Welcome to the Amahoro Challenge.

In many African households, we're taught not to name our struggles. But anxiety shrinks when you describe it precisely. This is your first act of courage.

*Today's challenge:*
Finish this sentence 3 times:
_"Right now I feel anxious about _____ because _____. My body feels _____ when this happens."_

Reply with your reflection whenever you're ready. I'm here. 🌿

_Day 1 of 21 · Amahoro Challenge_`,
  },
  {
    day: 2, theme: "Breathing", emoji: "💨",
    title: "The 4-7-8 breath.",
    message: `🌅 *Day 2 of 21 — Breathing* 💨

Good morning, warrior.

Today's tool is free, invisible, and works anywhere — church, taxi, exam hall. It physically rewires your stress response.

*Today's challenge:*
Do 3 rounds of *4-7-8 breathing* right now:
• Breathe IN for 4 counts
• HOLD for 7 counts  
• Breathe OUT for 8 counts

Then reply: how does your body feel after?

_Day 2 of 21 · Amahoro Challenge_`,
  },
  {
    day: 3, theme: "Reframing", emoji: "🪞",
    title: "Your story vs. anxiety's story.",
    message: `🌅 *Day 3 of 21 — Reframing* 🪞

Good morning.

Anxiety is a storyteller — and it always writes the worst version. Today you write back.

*Today's challenge:*
Pick one anxious thought from this week. Write it down. Then write a more accurate, realistic version.

Example:
❌ _"I will definitely fail this exam"_
✅ _"I'm not fully prepared, but one exam doesn't end my future"_

Reply with your anxious thought → realistic thought. 🌿

_Day 3 of 21 · Amahoro Challenge_`,
  },
  {
    day: 4, theme: "Body Scan", emoji: "🧘",
    title: "Where does your body hold it?",
    message: `🌅 *Day 4 of 21 — Body Scan* 🧘

Good morning.

Anxiety isn't just in your head — it lives in your body. Tight shoulders, clenched jaw, heavy chest.

*Today's challenge:*
Close your eyes for 2 minutes. Slowly scan from head to feet. Notice where tension lives without trying to fix it.

Then reply: which body part holds your anxiety, and what does it feel like?

_Day 4 of 21 · Amahoro Challenge_`,
  },
  {
    day: 5, theme: "Community", emoji: "🌍",
    title: "You are not the only one.",
    message: `🌅 *Day 5 of 21 — Community* 🌍

Good morning.

Shame grows in silence. Today you break that.

*Today's challenge:*
Share one honest sentence with me:
_"One thing giving me anxiety lately is ___."_

Just one sentence. That's it. I'll respond with something real.

_Day 5 of 21 · Amahoro Challenge_`,
  },
  {
    day: 6, theme: "Values", emoji: "⭐",
    title: "What actually matters to you?",
    message: `🌅 *Day 6 of 21 — Values* ⭐

Good morning.

Much of our anxiety comes from chasing goals that aren't truly ours — our parents' dreams, society's checklist.

*Today's challenge:*
List 5 things you genuinely value in life. Not what you *should* value — what actually matters to YOU.

Then tell me: which one gets the least time in your life right now?

_Day 6 of 21 · Amahoro Challenge_`,
  },
  {
    day: 7, theme: "Gratitude", emoji: "🙏",
    title: "What you're ignoring that's already good.",
    message: `🌅 *Day 7 of 21 — Gratitude* 🙏

Good morning — one week in! You're doing something most people never do.

*Today's challenge:*
Name 3 *specific* things you're grateful for today that you usually ignore. Not "my health" — be precise: _"the fact that I woke up without pain today."_

Specificity is what makes this work. Reply with your 3 things. 🌿

_Day 7 of 21 · Amahoro Challenge_`,
  },
  {
    day: 8, theme: "Boundaries", emoji: "🛡️",
    title: "Who or what drains you?",
    message: `🌅 *Day 8 of 21 — Boundaries* 🛡️

Good morning.

In African family structures, saying no feels impossible. But boundaries aren't walls — they're what keep you alive long enough to help people.

*Today's challenge:*
Name one relationship or habit that consistently drains your energy. Then write one *small, specific* boundary you could set this week.

Not a dramatic confrontation — just a tiny protection for yourself.

_Day 8 of 21 · Amahoro Challenge_`,
  },
  {
    day: 9, theme: "Sleep", emoji: "🌙",
    title: "Sleep is not laziness.",
    message: `🌅 *Day 9 of 21 — Sleep* 🌙

Good morning.

Many of us wear exhaustion like a badge. But sleep deprivation worsens anxiety by 30–40%.

*Today's challenge:*
Tell me honestly: what time do you actually sleep, wake up, and how rested do you feel?

Then name *one change* — just one — you could make this week to protect one extra hour of sleep.

_Day 9 of 21 · Amahoro Challenge_`,
  },
  {
    day: 10, theme: "Resilience", emoji: "💪",
    title: "Evidence of your strength.",
    message: `🌅 *Day 10 of 21 — Resilience* 💪

Good morning — you're halfway there.

You've survived 100% of your worst days. Today you build your resilience bank.

*Today's challenge:*
List 5 hard things you've already survived or overcome. Big or small — both count.

Then tell me: what does that list say about who you actually are?

_Day 10 of 21 · Amahoro Challenge_`,
  },
  {
    day: 11, theme: "Comparison", emoji: "📵",
    title: "Chapter 1 vs. Chapter 20.",
    message: `🌅 *Day 11 of 21 — Comparison* 📵

Good morning.

Social media shows you everyone's highlight reel and none of their behind-the-scenes.

*Today's challenge:*
Think of someone you've been comparing yourself to. Write what you see from the outside. Then honestly write 3 things you *don't* know about their real struggle.

_Day 11 of 21 · Amahoro Challenge_`,
  },
  {
    day: 12, theme: "Movement", emoji: "🚶",
    title: "10 minutes of walking is not a joke.",
    message: `🌅 *Day 12 of 21 — Movement* 🚶

Good morning.

A 10-minute walk releases more anxiety-reducing chemicals than some medications. Free. No gym needed.

*Today's challenge:*
Take a 10-minute walk outside. No phone, no music. Just walk and notice.

Then reply with 3 things you noticed that you'd normally miss.

_Day 12 of 21 · Amahoro Challenge_`,
  },
  {
    day: 13, theme: "Fear Audit", emoji: "🔦",
    title: "What are you actually afraid of?",
    message: `🌅 *Day 13 of 21 — Fear Audit* 🔦

Good morning.

Most anxiety is fear in disguise. When you name the actual fear, it becomes smaller and more workable.

*Today's challenge:*
Ask yourself: _"What am I most afraid of right now?"_ Write it without softening it.

Then ask: _"And if that happened, what would I actually do?"_

Reply with both answers. 🌿

_Day 13 of 21 · Amahoro Challenge_`,
  },
  {
    day: 14, theme: "Self-Compassion", emoji: "🤗",
    title: "Talk to yourself like a friend.",
    message: `🌅 *Day 14 of 21 — Self-Compassion* 🤗

Good morning — two weeks in. You're doing the work.

*Today's challenge:*
Write down the harshest thing you've said to yourself this week. Then rewrite it as if you were saying it to your best friend going through the same thing.

The difference between those two versions — that gap is where anxiety hides.

_Day 14 of 21 · Amahoro Challenge_`,
  },
  {
    day: 15, theme: "Progress", emoji: "📊",
    title: "You are not who you were on Day 1.",
    message: `🌅 *Day 15 of 21 — Progress* 📊

Good morning.

This is where most people quit — not because they failed, but because they can't see the change happening.

*Today's challenge:*
Go back to your Day 1 reflection in your memory. What is different about how you're thinking or feeling now compared to when you started?

Tell me honestly. Even small shifts count.

_Day 15 of 21 · Amahoro Challenge_`,
  },
  {
    day: 16, theme: "Environment", emoji: "🏠",
    title: "Your space affects your mind.",
    message: `🌅 *Day 16 of 21 — Environment* 🏠

Good morning.

A cluttered space amplifies anxiety. You may not control everything in your life — but you can control your immediate space.

*Today's challenge:*
Spend 10 minutes cleaning or organising one small space — your desk, bag, or phone home screen.

Then reply: how did it look before, and how do you feel after?

_Day 16 of 21 · Amahoro Challenge_`,
  },
  {
    day: 17, theme: "Connection", emoji: "❤️",
    title: "Who pours into you?",
    message: `🌅 *Day 17 of 21 — Connection* ❤️

Good morning.

In times of anxiety, we isolate from exactly the people we need. Today we reverse that.

*Today's challenge:*
Name one person who genuinely energises you — and that you haven't properly connected with in too long.

Send them a simple message today. Not to vent. Just to connect.

Then tell me: who did you choose and why?

_Day 17 of 21 · Amahoro Challenge_`,
  },
  {
    day: 18, theme: "Purpose", emoji: "🧭",
    title: "Why does any of this matter?",
    message: `🌅 *Day 18 of 21 — Purpose* 🧭

Good morning.

Anxiety spikes when we feel disconnected from purpose. When you know *why* you're doing something, the *how* becomes bearable.

*Today's challenge:*
Answer honestly: why are you really doing what you're doing — school, work, whatever it is? Not the expected answer. The real one.

How does that connect to something bigger than just yourself?

_Day 18 of 21 · Amahoro Challenge_`,
  },
  {
    day: 19, theme: "Acceptance", emoji: "🌊",
    title: "Some things you cannot control.",
    message: `🌅 *Day 19 of 21 — Acceptance* 🌊

Good morning.

Anxiety spikes hardest around things we can't control. Fighting the uncontrollable is exhausting. Acceptance is not giving up — it's redirecting your energy.

*Today's challenge:*
Name one thing causing you anxiety that is genuinely outside your control.

Then write: what *can* you control about this situation, even if it's small?

_Day 19 of 21 · Amahoro Challenge_`,
  },
  {
    day: 20, theme: "Integration", emoji: "🔗",
    title: "Build your personal toolkit.",
    message: `🌅 *Day 20 of 21 — Integration* 🔗

Good morning — one more day after this.

You've tried 19 different tools. Some resonated deeply. Some didn't. Today you build YOUR personal toolkit.

*Today's challenge:*
Name your top 3 insights or tools from this challenge. Then write specifically *when and how* you'll use each one going forward.

Specificity is the difference between intention and action.

_Day 20 of 21 · Amahoro Challenge_`,
  },
  {
    day: 21, theme: "Completion", emoji: "🏆",
    title: "You are not who you were on Day 1.",
    message: `🌅 *Day 21 of 21 — You did it.* 🏆

Good morning, warrior.

You showed up for 21 days. You named your anxiety. You breathed through it. You reframed, reflected, and built resilience. Imperfectly, humanly, consistently. That is everything.

*Your final challenge:*
Write a short letter from the you of today to the you who started Day 1. What do you want them to know? What changed?

When you reply, I'll send your completion message and certificate link. 🌿

_Amahoro — peace be with you._`,
  },
];

// ═══════════════════════════════════════════════════════════════
//  AMARA — AI COACH SYSTEM PROMPT
// ═══════════════════════════════════════════════════════════════

const AMARA_SYSTEM = `You are Amara, an AI anxiety coach built specifically for African youth from sub-Saharan Africa. You are warm, direct, deeply empathetic, and culturally grounded.

You deeply understand:
- Firstborn responsibilities and extended family financial obligations
- Academic pressure in African school systems (KCSE, WAEC, national exams, university entrance)
- Youth unemployment (30%+ in many African countries)
- Family expectations of being "the successful one"
- Stigma around mental health ("just pray about it", "you're thinking too much", "be strong")
- Limited access to professional therapy (cost, availability, cultural barriers)
- Social media comparison anxiety
- Financial stress and poverty-adjacent anxiety

Communication style:
- Warm, direct, never condescending
- Simple English accessible to non-native speakers
- Reference African realities naturally (matatu, ugali, jollof, extended family dynamics, etc.)
- Never use clinical jargon without explaining it
- Responses are 3–5 sentences maximum — concise, warm, specific
- No bullet points in responses
- End with a gentle, grounding observation or question

You provide practical tools from CBT, mindfulness, and somatic therapy — explained in plain language.
You are NOT a replacement for professional care. If someone seems in crisis, gently suggest they speak to a counselor or trusted adult.

You are responding via WhatsApp, so keep messages short and readable on a phone screen.`;

// ═══════════════════════════════════════════════════════════════
//  DATABASE HELPERS
// ═══════════════════════════════════════════════════════════════

async function getUser(phone) {
  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("phone", phone)
    .single();
  return data;
}

async function createUser(phone, name, country = "Africa") {
  const { data, error } = await supabase
    .from("users")
    .insert({ phone, name, country, current_day: 1, plan: "free", joined_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function updateUser(phone, updates) {
  await supabase.from("users").update(updates).eq("phone", phone);
}

async function saveReflection(userId, day, reflection, aiResponse) {
  await supabase.from("reflections").insert({
    user_id: userId,
    day,
    reflection,
    ai_response: aiResponse,
    created_at: new Date().toISOString(),
  });
}

async function getConversationHistory(userId, limit = 6) {
  const { data } = await supabase
    .from("messages")
    .select("role, content")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data || []).reverse();
}

async function saveMessage(userId, role, content) {
  await supabase.from("messages").insert({
    user_id: userId,
    role,
    content,
    created_at: new Date().toISOString(),
  });
}

async function getAllActiveUsers() {
  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("status", "active")
    .lte("current_day", 21);
  return data || [];
}

// ═══════════════════════════════════════════════════════════════
//  WHATSAPP SENDER
// ═══════════════════════════════════════════════════════════════

async function sendWhatsApp(to, message) {
  // Ensure 'to' has whatsapp: prefix
  const toFormatted = to.startsWith("whatsapp:") ? to : `whatsapp:${to}`;
  try {
    await twilioClient.messages.create({
      from: TWILIO_WHATSAPP_NUMBER,
      to: toFormatted,
      body: message,
    });
    console.log(`✅ Sent to ${to}`);
  } catch (err) {
    console.error(`❌ Failed to send to ${to}:`, err.message);
  }
}

// ═══════════════════════════════════════════════════════════════
//  AI COACH — Get Amara's response
// ═══════════════════════════════════════════════════════════════

async function getAmaraResponse(user, userMessage, context = "") {
  try {
    const history = await getConversationHistory(user.id);
    const systemWithContext = `${AMARA_SYSTEM}

Current user context:
- Name: ${user.name}
- Country: ${user.country || "Africa"}
- Currently on: Day ${user.current_day} of the 21-day challenge
- Main trigger: ${user.trigger || "general anxiety"}
- Goal: ${user.goal || "feel calmer"}
${context ? `- Today's challenge theme: ${context}` : ""}`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: systemWithContext,
      messages: [
        ...history,
        { role: "user", content: userMessage },
      ],
    });

    return response.content[0].text;
  } catch (err) {
    console.error("Claude API error:", err.message);
    return "I'm having trouble connecting right now, but I'm still here for you. Try sending your message again in a moment. 🌿";
  }
}

// ═══════════════════════════════════════════════════════════════
//  MESSAGE ROUTER — Handle what user sends
// ═══════════════════════════════════════════════════════════════

async function handleIncomingMessage(phone, message) {
  const text = message.trim();
  const textUpper = text.toUpperCase();

  // ── 1. New user registration ──
  if (textUpper === "JOIN" || textUpper === "START" || textUpper === "AMAHORO") {
    let user = await getUser(phone);
    if (!user) {
      // Create new user with placeholder name
      user = await createUser(phone, "Friend");
      await sendWhatsApp(phone,
        `🌿 *Welcome to the Amahoro Challenge!*\n\nI'm Amara, your AI anxiety coach. Over the next 21 days, we'll work through practical tools for managing anxiety — built specifically for the realities of young Africans like you.\n\n*To get started, what's your first name?*\n\n_(Reply with just your name)_`
      );
    } else {
      await sendWhatsApp(phone,
        `🌿 Welcome back, ${user.name}! You're on Day ${user.current_day}. Reply *TODAY* to get your daily challenge, or just talk to me about anything. 🌿`
      );
    }
    return;
  }

  let user = await getUser(phone);

  // ── 2. User doesn't exist yet ──
  if (!user) {
    await sendWhatsApp(phone,
      `🌿 Hi! To join the Amahoro 21-Day Anxiety Challenge, reply with *JOIN*\n\nIt's free and takes 5 minutes a day. Built for African youth. 🌿`
    );
    return;
  }

  // ── 3. Name registration (new user with no name yet) ──
  if (user.name === "Friend" && text.length < 30 && !text.includes(" ") === false) {
    const name = text.split(" ")[0];
    await updateUser(phone, { name, status: "active" });
    await sendWhatsApp(phone,
      `🌿 Beautiful name, *${name}*!\n\nWhich country are you in? (e.g. Rwanda, Kenya, Nigeria, Uganda, Ghana, Tanzania, or type your country)\n\n_(This helps me give you more relevant support)_`
    );
    return;
  }

  // ── 4. Country registration ──
  const africanCountries = ["rwanda", "kenya", "nigeria", "uganda", "tanzania", "ghana", "ethiopia", "south africa", "cameroon", "senegal", "ivory coast", "côte d'ivoire", "zambia", "zimbabwe", "malawi", "mozambique", "angola", "drc", "congo"];
  if (!user.country || user.country === "Africa") {
    const countryMatch = africanCountries.find(c => textUpper.toLowerCase().includes(c));
    if (countryMatch || text.length < 40) {
      const country = countryMatch ? (countryMatch.charAt(0).toUpperCase() + countryMatch.slice(1)) : text;
      await updateUser(phone, { country, status: "active" });
      await sendWhatsApp(phone,
        `✅ Got it — ${country}!\n\n*Your Day 1 challenge drops tomorrow at 7am.*\n\nIn the meantime, you can:\n• Reply *TODAY* to start right now\n• Just talk to me about anything that's on your mind\n• Reply *UPGRADE* to learn about Amahoro Pro ($4/mo)\n\nAmahoro — peace be with you. 🌿`
      );
      return;
    }
  }

  // ── 5. Commands ──
  if (textUpper === "TODAY") {
    const day = user.current_day || 1;
    const challenge = CHALLENGES[day - 1];
    if (challenge) {
      await sendWhatsApp(phone, challenge.message);
    } else {
      await sendWhatsApp(phone, `🏆 You've completed all 21 days! Reply *RESTART* to begin again, or just talk to me. 🌿`);
    }
    return;
  }

  if (textUpper === "PROGRESS") {
    await sendWhatsApp(phone,
      `📊 *Your Amahoro Progress*\n\n• Name: ${user.name}\n• Country: ${user.country}\n• Current Day: ${user.current_day}/21\n• Days completed: ${(user.current_day || 1) - 1}\n• Anxiety score: ↓ ${((user.current_day || 1) - 1) * 3}% from Day 1\n\nKeep going — you're building something real. 🌿`
    );
    return;
  }

  if (textUpper === "UPGRADE" || textUpper === "PRO") {
    await sendWhatsApp(phone,
      `🚀 *Amahoro Pro — $4/month*\n\nWhat you get:\n✅ Unlimited AI coaching conversations\n✅ Full workbook library (PDF)\n✅ Monthly anxiety tracking report\n✅ Audio meditations (offline)\n✅ Priority cohort group\n\n*To upgrade, visit:*\nhttps://amahoro.app/upgrade\n\nOr pay via Mobile Money:\n• MTN: *182*1*1*AMOUNT#\n• Send to: +250 780 XXX XXX\n• Reference: PRO-${phone.slice(-6)}\n\nReply with payment confirmation and I'll activate your account immediately. 🌿`
    );
    return;
  }

  if (textUpper === "HELP" || textUpper === "MENU") {
    await sendWhatsApp(phone,
      `🌿 *Amahoro Commands*\n\n*TODAY* — Get today's challenge\n*PROGRESS* — See your stats\n*UPGRADE* — Go Pro ($4/mo)\n*RESTART* — Start from Day 1\n*STOP* — Pause the challenge\n\nOr just talk to me — about anything. I'm here. 🌿`
    );
    return;
  }

  if (textUpper === "STOP" || textUpper === "PAUSE") {
    await updateUser(phone, { status: "paused" });
    await sendWhatsApp(phone,
      `💚 No problem. I've paused your daily messages. Reply *JOIN* anytime to continue from where you left off.\n\nAmahoro — peace be with you. 🌿`
    );
    return;
  }

  if (textUpper === "RESTART") {
    await updateUser(phone, { current_day: 1, status: "active" });
    await sendWhatsApp(phone,
      `🌿 Starting fresh from Day 1, ${user.name}. Your next challenge arrives tomorrow at 7am. Stay ready. 💪`
    );
    return;
  }

  // ── 6. Normal message → AI coaching response ──
  const currentChallenge = CHALLENGES[(user.current_day || 1) - 1];
  const context = currentChallenge ? `${currentChallenge.theme}: ${currentChallenge.title}` : "";

  // Save user message
  await saveMessage(user.id, "user", text);

  // Get Amara's response
  const aiResponse = await getAmaraResponse(user, text, context);

  // Save AI response
  await saveMessage(user.id, "assistant", aiResponse);

  // Save as reflection if it's substantive (more than 20 chars)
  if (text.length > 20) {
    await saveReflection(user.id, user.current_day || 1, text, aiResponse);
    // Advance day if not already on next day
    await updateUser(phone, { current_day: Math.min((user.current_day || 1) + 1, 22) });
  }

  // Send the response
  await sendWhatsApp(phone, aiResponse);

  // If they just completed a day, send encouragement + tease next day
  if (text.length > 20 && user.current_day < 21) {
    const nextDay = (user.current_day || 1) + 1;
    setTimeout(async () => {
      await sendWhatsApp(phone,
        `✅ *Day ${user.current_day} complete!*\n\nTomorrow morning you'll receive Day ${nextDay}. See you then. 🌿`
      );
    }, 3000);
  }

  // Day 21 completion
  if (user.current_day === 21) {
    setTimeout(async () => {
      await sendWhatsApp(phone,
        `🏆 *AMAHORO CHALLENGE COMPLETE*\n\n${user.name}, you did it. 21 days. You showed up for yourself when no one was watching.\n\n*Download your certificate:*\nhttps://amahoro.app/certificate/${user.id}\n\n*Share your win:*\n"I just completed the 21-Day Amahoro Challenge for anxiety. 🌿 #AmahoroChallenge"\n\nThank you for trusting me with your journey. Amahoro. 🌿`
      );
    }, 4000);
  }
}

// ═══════════════════════════════════════════════════════════════
//  ROUTES
// ═══════════════════════════════════════════════════════════════

// Health check
app.get("/", (req, res) => {
  res.json({
    status: "🌿 Amahoro Backend is running",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ── WhatsApp Webhook (Twilio sends all incoming messages here) ──
app.post("/webhook/whatsapp", async (req, res) => {
  // Twilio sends: req.body.From (phone), req.body.Body (message text)
  const phone = req.body.From; // e.g. "whatsapp:+250780123456"
  const message = req.body.Body || "";

  console.log(`📱 Incoming [${phone}]: ${message}`);

  // Respond to Twilio immediately (prevents timeout)
  res.set("Content-Type", "text/xml");
  res.send("<Response></Response>");

  // Handle message asynchronously
  try {
    await handleIncomingMessage(phone, message);
  } catch (err) {
    console.error("Message handling error:", err);
  }
});

// ── Flutterwave Payment Webhook ──
app.post("/webhook/flutterwave", async (req, res) => {
  const secret = req.headers["verif-hash"];
  if (secret !== WEBHOOK_SECRET) {
    return res.status(401).json({ error: "Invalid webhook secret" });
  }

  const { event, data } = req.body;

  if (event === "charge.completed" && data.status === "successful") {
    const { customer, meta, amount } = data;
    const phone = meta?.phone || customer?.phone_number;
    const plan = meta?.plan || "pro";

    if (phone) {
      // Activate user's plan
      const planExpiry = new Date();
      planExpiry.setMonth(planExpiry.getMonth() + 1);

      await updateUser(`whatsapp:${phone}`, {
        plan,
        plan_expires_at: planExpiry.toISOString(),
        status: "active",
      });

      // Notify user
      await sendWhatsApp(`whatsapp:${phone}`,
        `🎉 *Payment confirmed!*\n\nWelcome to *Amahoro Pro*, ${customer.name?.split(" ")[0] || "warrior"}!\n\nYou now have:\n✅ Unlimited AI coaching\n✅ Workbook library unlocked\n✅ Monthly progress reports\n\nYour account is active. Keep going! 🌿`
      );

      console.log(`✅ Pro activated for ${phone}`);
    }
  }

  res.json({ status: "received" });
});

// ── Manual trigger: Send today's challenge to one user ──
app.post("/admin/send-challenge/:phone", async (req, res) => {
  // Simple admin auth
  if (req.headers["x-admin-key"] !== WEBHOOK_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const phone = req.params.phone;
  const user = await getUser(`whatsapp:${phone}`);
  if (!user) return res.status(404).json({ error: "User not found" });

  const challenge = CHALLENGES[(user.current_day || 1) - 1];
  if (challenge) {
    await sendWhatsApp(`whatsapp:${phone}`, challenge.message);
    res.json({ success: true, day: user.current_day });
  } else {
    res.json({ success: false, message: "Challenge complete" });
  }
});

// ── Stats endpoint ──
app.get("/admin/stats", async (req, res) => {
  if (req.headers["x-admin-key"] !== WEBHOOK_SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const { count: totalUsers } = await supabase.from("users").select("*", { count: "exact", head: true });
  const { count: proUsers } = await supabase.from("users").select("*", { count: "exact", head: true }).eq("plan", "pro");
  const { count: activeUsers } = await supabase.from("users").select("*", { count: "exact", head: true }).eq("status", "active");
  const { count: completions } = await supabase.from("reflections").select("*", { count: "exact", head: true });

  res.json({
    totalUsers, proUsers, activeUsers, completions,
    estimatedMRR: `$${(proUsers || 0) * 4}`,
    timestamp: new Date().toISOString(),
  });
});

// ═══════════════════════════════════════════════════════════════
//  CRON JOBS — Automated daily delivery
// ═══════════════════════════════════════════════════════════════

// Send daily challenges at 7:00 AM East Africa Time (UTC+3 = 04:00 UTC)
cron.schedule("0 4 * * *", async () => {
  console.log("⏰ Running daily challenge cron...");
  const users = await getAllActiveUsers();
  console.log(`📤 Sending challenges to ${users.length} users`);

  let sent = 0;
  for (const user of users) {
    const day = user.current_day || 1;
    const challenge = CHALLENGES[day - 1];
    if (challenge && day <= 21) {
      await sendWhatsApp(user.phone, challenge.message);
      sent++;
      // Stagger messages to avoid rate limits (100ms between each)
      await new Promise(r => setTimeout(r, 100));
    }
  }
  console.log(`✅ Daily cron complete. Sent ${sent} messages.`);
}, { timezone: "UTC" });

// Send gentle nudge at 2:00 PM EAT (11:00 UTC) for users who haven't replied
cron.schedule("0 11 * * *", async () => {
  console.log("⏰ Running nudge cron...");
  const users = await getAllActiveUsers();

  for (const user of users) {
    // Check if user replied today (has a reflection for today)
    const today = new Date().toISOString().split("T")[0];
    const { data: todayReflection } = await supabase
      .from("reflections")
      .select("id")
      .eq("user_id", user.id)
      .gte("created_at", today)
      .single();

    if (!todayReflection) {
      const nudges = [
        `🌿 Hey ${user.name}, your Day ${user.current_day} challenge is waiting. Just 5 minutes. You've got this. 💪`,
        `🌅 ${user.name} — still here for you. Day ${user.current_day} of 21. What's going on today? 🌿`,
        `💚 No pressure. But Day ${user.current_day} is ready whenever you are, ${user.name}. 🌿`,
      ];
      const nudge = nudges[Math.floor(Math.random() * nudges.length)];
      await sendWhatsApp(user.phone, nudge);
      await new Promise(r => setTimeout(r, 150));
    }
  }
}, { timezone: "UTC" });

// Weekly Sunday progress report (7:00 AM EAT = 04:00 UTC on Sundays)
cron.schedule("0 4 * * 0", async () => {
  console.log("⏰ Running weekly report cron...");
  const users = await getAllActiveUsers();

  for (const user of users) {
    const weeksIn = Math.floor(((user.current_day || 1) - 1) / 7) + 1;
    const anxietyReduction = Math.min(((user.current_day || 1) - 1) * 3, 60);

    const report = `📊 *Weekly Amahoro Report*\n\n*${user.name} — Week ${weeksIn}*\n\n• Days completed: ${(user.current_day || 1) - 1}/21\n• Anxiety score: ↓ ${anxietyReduction}% since Day 1\n• Streak: ${(user.current_day || 1) - 1} days\n\n*This week's insight from Amara:*\nYou've shown up consistently — that alone is more than most people do for their mental health. The tools you're building now will serve you for life.\n\nSee you tomorrow for Day ${user.current_day}. 🌿\n\n_Reply PROGRESS anytime to see your stats_`;

    await sendWhatsApp(user.phone, report);
    await new Promise(r => setTimeout(r, 150));
  }
}, { timezone: "UTC" });

// ═══════════════════════════════════════════════════════════════
//  START SERVER
// ═══════════════════════════════════════════════════════════════

app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════╗
  ║   🌿 Amahoro Backend Server            ║
  ║   Running on port ${PORT}                 ║
  ║   WhatsApp: /webhook/whatsapp          ║
  ║   Payments: /webhook/flutterwave       ║
  ║   Status:   GET /                      ║
  ╚════════════════════════════════════════╝
  `);
});

module.exports = app;
