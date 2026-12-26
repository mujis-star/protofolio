import { NextResponse } from "next/server";
import content from "@/data/content.json";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface BotResponse {
  reply: string;
  mode: "gemini" | "openai" | "local";
  navigateTo?: string | null;
  action?: "dance" | "wave" | "spin" | "backflip" | "handstand" | null;
}

const VALID_SECTIONS = new Set(["about", "services", "skills", "projects", "experience", "contact"]);
const VALID_ACTIONS = new Set(["dance", "wave", "spin", "backflip", "handstand"]);

function buildSystemPrompt(): string {
  const projectSummary = content.projects
    .map(
      (p) =>
        `- ${p.title} (${p.category})${p.link ? ` [${p.link}]` : ""}: ${p.description} Tech: ${p.techStack.join(", ")}.`
    )
    .join("\n");

  const skillSummary = content.skills
    .map((s) => `- ${s.category}: ${s.items.join(", ")}`)
    .join("\n");

  const expSummary = content.experience
    .map((e) => `- ${e.role} @ ${e.company} (${e.period}): ${e.description}`)
    .join("\n");

  return `You are Mujeeb's compact, friendly 3D portfolio assistant robot.
Keep every reply concise (1 to 3 short sentences, plain text, no markdown headings or bullet walls).
Only use facts provided below. Never invent projects, metrics, or links.

Profile:
- Name: ${content.personal.name}
- Role: ${content.personal.role}
- Location: ${content.personal.location}
- Bio: ${content.personal.bio}
- Email: ${content.personal.email}
- Phone: ${content.personal.phone}
- GitHub: ${content.personal.github}
- LinkedIn: ${content.personal.linkedin}
- Availability: ${content.personal.availabilityStatus}

About:
${content.about.paragraphs.join(" ")}

Projects:
${projectSummary}

Skills:
${skillSummary}

Experience:
${expSummary}

If the user clearly wants to jump to a section, end your reply with [[NAV:section_id]] where section_id is one of: about, services, skills, projects, experience, contact.
If the user asks you to dance, wave, spin, flip/backflip, or handstand, respond playfully and end with [[ACTION:dance]], [[ACTION:wave]], [[ACTION:spin]], [[ACTION:backflip]], or [[ACTION:handstand]].`;
}

function detectNavigationTarget(text: string): string | null {
  const lower = text.toLowerCase();
  if (/\b(contact|email|hire|reach|phone|call|message|talk)\b/.test(lower)) return "contact";
  if (/\b(project|portfolio|build|work|synapse|print|lab twin|telemetry|watcher|itqan|fog|pfsense)\b/.test(lower)) return "projects";
  if (/\b(skill|stack|tech|ai tool|chatgpt|gemini|claude|cursor|software)\b/.test(lower)) return "skills";
  if (/\b(experience|job|role|career|history)\b/.test(lower)) return "experience";
  if (/\b(service|offer|what can he|what does he build)\b/.test(lower)) return "services";
  if (/\b(about|who is|bio|location|where|kannur|kerala|mujeeb)\b/.test(lower)) return "about";
  return null;
}

/**
 * Instant local responder grounded in content.json.
 * Works immediately without an API key; seamlessly upgraded when GEMINI_API_KEY is set.
 */
function localSmartReply(message: string): BotResponse {
  const q = message.toLowerCase().trim();
  const nav = detectNavigationTarget(q);

  if (/\b(backflip|flip|acrobat|somersault|jump)\b/.test(q)) {
    return {
      reply: `Watch this! *executing aerial backflip sequence*`,
      mode: "local",
      navigateTo: null,
      action: "backflip",
    };
  }

  if (/\b(handstand|upside down|invert)\b/.test(q)) {
    return {
      reply: `Engaging gyroscopes... *holding inverted handstand*`,
      mode: "local",
      navigateTo: null,
      action: "handstand",
    };
  }

  if (/\b(dance|boogie|groove|vibe|party|moves|subject three|kemusan)\b/.test(q)) {
    return {
      reply: `Watch this! *initiating tiny lab-bot dance protocol*`,
      mode: "local",
      navigateTo: null,
      action: "dance",
    };
  }

  if (/\b(spin|twirl|flip|rotate|360)\b/.test(q)) {
    return {
      reply: `Wheee — doing a quick 360 check!`,
      mode: "local",
      navigateTo: null,
      action: "spin",
    };
  }

  if (/\b(wave|say hi|hello bot)\b/.test(q)) {
    return {
      reply: `Hello! Waving from the bottom corner!`,
      mode: "local",
      navigateTo: null,
      action: "wave",
    };
  }

  if (/\b(your name|who are you|what are you|call you)\b/.test(q)) {
    return {
      reply: `I'm Nexus, Mujeeb's mini lab bot! I can guide you around the site, answer questions about his builds, or even do a quick dance.`,
      mode: "local",
      navigateTo: null,
      action: "wave",
    };
  }

  if (/^(hi|hey|hello|yo|salam|namaste)\b/.test(q)) {
    return {
      reply: `Hey! I'm Mujeeb's mini bot. Ask me about his projects (like DiGiHub Print Portal, the 3D Lab Twin, or Telemetry 2.0), his skills, AI tools, or how to contact him.`,
      mode: "local",
      navigateTo: null,
    };
  }

  if (/\b(synapse|byod|netwatch|digiagent|plugin|classroom|teacher|screenlock)\b/.test(q)) {
    return {
      reply: `Synapse (v4.11.9.6) is Mujeeb's black-themed, Veyon-like cross-platform classroom monitoring & BYOD app — with a custom dark Qt UI theme, silent Windows/Linux Lab & BYOD installers, key-based teacher auth, privacy toggles, a PowerShell auto-updater pushing 21 plugins, NetWatch monitoring across 40 endpoints, and Ubuntu AD/hardening scripts.`,
      mode: "local",
      navigateTo: "projects",
    };
  }

  if (/\b(print|canon|ir2224|duplex)\b/.test(q)) {
    return {
      reply: `DiGiHub Print Portal (print.digihub.net) lets campus users print A4/A3 docs directly from the browser with live Canon iR2224 sleep/toner alerts, Google Drive & OneDrive imports, ₹3/sheet summary, and a 1-click .bat extension installer.`,
      mode: "local",
      navigateTo: "projects",
    };
  }

  if (/\b(telemetry|watcher|dns|syslog|dpdp|5140)\b/.test(q)) {
    return {
      reply: `DIGIHUB Telemetry 2.0 (watcher.digihub.net) ingests pfSense Unbound DNS syslog over UDP:5140 into MariaDB — tracking 44 registered devices, 508 synced FreeRADIUS/AD students, and 4.1M+ correlated DNS events with zero payload decryption.`,
      mode: "local",
      navigateTo: "projects",
    };
  }

  if (/\b(lab|3d|twin|ryzen|133|workstation)\b/.test(q)) {
    return {
      reply: `DIGIHUB Computing Lab (lab.digihub.net) is an interactive 3D digital twin showcasing 23/23 verified AMD Ryzen workstations (16 GB RAM), 133+ deployed software suites, a 1.0 Gbps zero-trust network, plus Student Lookup & Staff Portals.`,
      mode: "local",
      navigateTo: "projects",
    };
  }

  if (/\b(itqan|friends|artfeast)\b/.test(q)) {
    return {
      reply: `ITQAN Friends (itqan-friends.vercel.app) is a Next.js + Firebase community portal on Vercel with auth, Firestore, and verified Google Search indexing. Mujeeb also managed CI/CD & sitemaps for Itqan Artfeast.`,
      mode: "local",
      navigateTo: "projects",
    };
  }

  if (/\b(ai|chatgpt|gemini|claude|copilot|cursor|prompt|automation)\b/.test(q)) {
    return {
      reply: `Yes! Mujeeb actively uses ChatGPT, Gemini, Claude, and AI coding assistants (Copilot/Cursor) for rapid prototyping, prompt engineering, troubleshooting, workflow automation, documentation, and AI-assisted media design.`,
      mode: "local",
      navigateTo: "skills",
    };
  }

  if (/\b(project|built|made|portfolio|work)\b/.test(q)) {
    const names = content.projects.map((p) => p.title).join(", ");
    return {
      reply: `Key builds include ${names}. I've scrolled you to Projects so you can open any case study!`,
      mode: "local",
      navigateTo: "projects",
    };
  }

  if (/\b(skill|stack|tech|tool|language|know)\b/.test(q)) {
    const cats = content.skills.map((s) => s.category).join(", ");
    return {
      reply: `Mujeeb covers ${cats} — bridging pfSense, Proxmox VE, Samba AD & FOG Server with Next.js, Firebase, Adobe CC, and modern AI tools.`,
      mode: "local",
      navigateTo: "skills",
    };
  }

  if (/\b(contact|email|phone|reach|hire|connect|github|linkedin)\b/.test(q)) {
    return {
      reply: `You can reach Mujeeb at ${content.personal.email}, call ${content.personal.phone}, or visit GitHub (${content.personal.github}).`,
      mode: "local",
      navigateTo: "contact",
    };
  }

  if (/\b(resume|cv|download)\b/.test(q)) {
    return {
      reply: `You can grab Mujeeb's resume right from the Resume button in the top navbar or Hero section (/resume.pdf).`,
      mode: "local",
      navigateTo: null,
    };
  }

  if (/\b(experience|work history|role|job)\b/.test(q)) {
    return {
      reply: `Mujeeb works as a Computer Lab Assistant & Student Admin, managing lab ops, pfSense/Samba AD/Proxmox infrastructure, and production web portals like DiGiHub & ITQAN Friends.`,
      mode: "local",
      navigateTo: "experience",
    };
  }

  if (/\b(who|about|bio|where|location|kerala|kannur)\b/.test(q)) {
    return {
      reply: `${content.personal.name} is a student and computer lab assistant in ${content.personal.location}, blending systems/network admin, full-stack web deployment, media design, and AI workflows.`,
      mode: "local",
      navigateTo: "about",
    };
  }

  return {
    reply: `I can help with Mujeeb's projects (Synapse, Print Portal, 3D Lab Twin, Telemetry 2.0, ITQAN Friends), skills, AI tools, experience, or contact details — try asking about any of those!`,
    mode: "local",
    navigateTo: nav,
  };
}

function parseDirectives(text: string): {
  cleanReply: string;
  navigateTo: string | null;
  action: "dance" | "wave" | "spin" | "backflip" | "handstand" | null;
} {
  const navMatch = text.match(/\[\[NAV:([a-z]+)\]\]/i);
  const navCandidate = navMatch ? navMatch[1].toLowerCase() : null;
  const navigateTo = navCandidate && VALID_SECTIONS.has(navCandidate) ? candidateToSection(navCandidate) : null;

  const actionMatch = text.match(/\[\[ACTION:([a-z]+)\]\]/i);
  const actionCandidate = actionMatch ? actionMatch[1].toLowerCase() : null;
  const action =
    actionCandidate && VALID_ACTIONS.has(actionCandidate)
      ? (actionCandidate as "dance" | "wave" | "spin" | "backflip" | "handstand")
      : null;

  const cleanReply = text
    .replace(/\[\[NAV:[a-z]+\]\]/gi, "")
    .replace(/\[\[ACTION:[a-z]+\]\]/gi, "")
    .trim();
  return { cleanReply, navigateTo, action };
}

function candidateToSection(candidate: string): string | null {
  return VALID_SECTIONS.has(candidate) ? candidate : null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      history?: ChatMessage[];
    };

    const message = (body.message ?? "").trim().slice(0, 600);
    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const systemPrompt = buildSystemPrompt();

    // 1. OpenAI-compatible provider (OpenAI, DeepSeek, Groq, OpenRouter, etc.)
    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    if (openaiKey) {
      const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(
        /\/+$/,
        ""
      );
      const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

      const upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.55,
          max_tokens: 1500,
          messages: [
            { role: "system", content: systemPrompt },
            ...history.map((m) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: String(m.content).slice(0, 600),
            })),
            { role: "user", content: message },
          ],
        }),
      });

      if (upstream.ok) {
        const payload = (await upstream.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = payload.choices?.[0]?.message?.content?.trim();
        if (rawText) {
          const { cleanReply, navigateTo, action } = parseDirectives(rawText);
          return NextResponse.json(
            {
              reply: cleanReply,
              mode: "openai",
              navigateTo,
              action,
            } satisfies BotResponse,
            { status: 200 }
          );
        }
      } else {
        console.error("OpenAI-compatible API error:", upstream.status);
      }
    }

    // 2. Google Gemini API provider
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      return NextResponse.json(localSmartReply(message), { status: 200 });
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
    const contents = [
      ...history.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: String(m.content).slice(0, 600) }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 600,
        },
      }),
    });

    if (!upstream.ok) {
      console.error("Gemini API error:", upstream.status);
      return NextResponse.json(localSmartReply(message), { status: 200 });
    }

    const payload = (await upstream.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!rawText) {
      return NextResponse.json(localSmartReply(message), { status: 200 });
    }

    const { cleanReply, navigateTo, action } = parseDirectives(rawText);
    return NextResponse.json(
      {
        reply: cleanReply,
        mode: "gemini",
        navigateTo,
        action,
      } satisfies BotResponse,
      { status: 200 }
    );
  } catch (error) {
    console.error("Chat route error:", error);
    return NextResponse.json(
      {
        reply: "Something tripped on my end — try asking again in a second!",
        mode: "local",
        navigateTo: null,
        action: null,
      } satisfies BotResponse,
      { status: 200 }
    );
  }
}
