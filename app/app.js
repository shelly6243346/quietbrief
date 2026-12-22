(function () {
  "use strict";

  var STORAGE_KEY = "quietbrief.workspace.v1";
  var CLIENTS = [
    "Meridian Health",
    "Northstar Retail",
    "Veloce Robotics",
    "Executive Recruiting"
  ];
  var TEMPLATES = [
    "Discovery Call",
    "Client Check-In",
    "Advisory Session",
    "Candidate Interview",
    "1-on-1"
  ];
  var MEMORY_CHIPS = [
    "What did we promise Meridian Health?",
    "Which action items are still open?",
    "What risks came up with Northstar Retail?",
    "What did Jordan Hale say about product leadership?",
    "What decisions were made with Veloce Robotics?"
  ];

  var LIVE_SCRIPTS = {
    "Discovery Call": [
      "[00:18] Client: Thanks for making time. We need a clearer picture before we commit budget.",
      "[01:04] Client: The current process lives in spreadsheets and side chats.",
      "[02:11] You: What would a successful first 30 days look like?",
      "[02:40] Client: A written scope, named owners, and no surprises for legal.",
      "[03:26] Client: If we cannot show the data flow, security will pause the pilot."
    ],
    "Client Check-In": [
      "[00:12] Client: Circling back on the items from last time.",
      "[00:48] Client: Legal still has the redlines. We should not pretend that is done.",
      "[01:33] You: I will send a status note today with owners and dates.",
      "[02:05] Client: Please keep the recap short enough to forward internally."
    ],
    "Advisory Session": [
      "[00:20] Client: We need a recommendation, not a tour of options.",
      "[01:02] Client: Store teams will ignore anything that adds a login.",
      "[01:47] You: Then the pilot should sit inside the tools they already open.",
      "[02:28] Client: Agreed. Put the decision and the risks in the recap."
    ],
    "Candidate Interview": [
      "[00:15] Candidate: I led a platform team through a messy rebuild last year.",
      "[01:08] You: How did you handle a stakeholder who wanted speed over quality?",
      "[01:41] Candidate: I wrote the tradeoff down, named the risk, and asked for a decision.",
      "[02:22] Candidate: I would want a 90-day plan before changing the roadmap."
    ],
    "1-on-1": [
      "[00:10] Colleague: I want a clearer priority list for the next two weeks.",
      "[00:44] You: What is blocking the client recap from going out on time?",
      "[01:16] Colleague: I am waiting on one owner and I have not chased it.",
      "[01:50] You: Let's name the owner and the date before we leave this call."
    ]
  };

  var state = {
    meetings: [],
    view: "meetings",
    clientFilter: "",
    activeMeetingId: null,
    tab: "notes",
    tone: "warm",
    actionStatus: "all",
    actionClient: "",
    liveTimer: null,
    liveIndex: 0,
    recognition: null,
    dictating: false
  };

  var els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function excerpt(text) {
    var value = String(text || "").replace(/\s+/g, " ").trim();
    return value.length > 168 ? value.slice(0, 165) + "..." : value;
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function nowTime() {
    var d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function localStorageBytes() {
    var total = 0;
    for (var i = 0; i < localStorage.length; i += 1) {
      var key = localStorage.key(i);
      var value = localStorage.getItem(key) || "";
      total += (key.length + value.length) * 2;
    }
    return total;
  }

  function sampleMeetings() {
    return [
      {
        id: "mtg-meridian-discovery",
        sample: true,
        title: "Meridian Health — vendor discovery",
        client: "Meridian Health",
        date: "2026-12-08",
        time: "10:00",
        attendees: "Priya Shah, Daniel Cho, Alex Rivera",
        template: "Discovery Call",
        notes: [
          "- Priya Shah, CISO: HIPAA vendor review still open",
          "- Need written data-flow diagram before security will schedule the pilot",
          "- Daniel Cho: SSO has to land before the pilot, not after",
          "- We promised a redlined MSA on the intro call and it has not gone out",
          "- Decision: start with read-only reporting, no PHI export",
          "- Risk: legal is slow; 12 Jan kickoff slips if MSA waits",
          "- Action: Alex to send data-flow draft to Priya by Friday",
          "- Open question: who signs the BAA on Meridian's side?"
        ].join("\n"),
        transcript: [
          "[00:11] Priya Shah: Before we talk features, I need to know where the data sits.",
          "[00:42] Alex Rivera: Understood. We will keep this to a written data-flow, not a slide.",
          "[01:18] Daniel Cho: SSO cannot be a phase-two item. If clinicians need a second login, adoption dies.",
          "[02:06] Priya Shah: The HIPAA vendor review is still open. Please do not treat that as paperwork.",
          "[03:14] Alex Rivera: Last time we said a redlined MSA would follow. That is still on us.",
          "[04:02] Daniel Cho: If legal holds the MSA, the 12 January kickoff slips. That is the long pole.",
          "[04:48] Priya Shah: Start with read-only reporting. No PHI export until the review closes.",
          "[05:21] Alex Rivera: Agreed. I will send the data-flow draft by Friday.",
          "[05:49] Priya Shah: And tell me who signs the BAA. I do not want that bouncing between counsel."
        ].join("\n")
      },
      {
        id: "mtg-meridian-checkin",
        sample: true,
        title: "Meridian Health — security check-in",
        client: "Meridian Health",
        date: "2026-12-16",
        time: "15:30",
        attendees: "Priya Shah, Daniel Cho, Alex Rivera",
        template: "Client Check-In",
        notes: [
          "- Follow-up from 8 Dec discovery",
          "- Data-flow draft sent; Priya asked for subprocessors named on page 2",
          "- MSA redlines still with our counsel — we owe a date, not another apology",
          "- Daniel confirmed IdP is Okta; SSO test tenant can be ready next week",
          "- Decision: keep pilot read-only until vendor review closes",
          "- Action: Alex to send revised data-flow by 18 Dec",
          "- Action: counsel to return MSA redlines by 19 Dec",
          "- Risk: if redlines miss Friday, Priya will move the January kickoff",
          "- Promise to carry forward: written data-flow, SSO before pilot, redlined MSA"
        ].join("\n"),
        transcript: [
          "[00:09] Priya Shah: I have the data-flow. Page 2 still says 'cloud vendors' instead of naming subprocessors.",
          "[00:51] Alex Rivera: Fair. I will revise it and send the named list by Thursday.",
          "[01:27] Daniel Cho: Okta is the IdP. I can stand up a test tenant next week if the metadata is ready.",
          "[02:10] Priya Shah: Good. SSO still has to work before anyone sees a dashboard.",
          "[02:44] Alex Rivera: The MSA redlines are still with our counsel. I will not call that done.",
          "[03:18] Priya Shah: Then give me a date. If redlines miss Friday, I move the January kickoff.",
          "[04:02] Alex Rivera: Understood. I will chase counsel for 19 December and put it in the recap.",
          "[04:36] Daniel Cho: Please keep the follow-up short. I need something I can forward to IT.",
          "[05:05] Priya Shah: And confirm we are still read-only. No PHI export."
        ].join("\n")
      },
      {
        id: "mtg-northstar-advisory",
        sample: true,
        title: "Northstar Retail — Q1 store ops advisory",
        client: "Northstar Retail",
        date: "2026-12-11",
        time: "09:00",
        attendees: "Maya Chen, Luis Ortega, Alex Rivera",
        template: "Advisory Session",
        notes: [
          "- Maya Chen, VP Stores: holiday staffing reports arrive two days late",
          "- Luis Ortega wants a recommendation, not a menu of dashboards",
          "- Store managers will ignore any tool that needs a new login",
          "- Decision: pilot a Monday exception digest inside email, not a new portal",
          "- Action: Alex to draft the digest spec by 15 Dec",
          "- Action: Maya to name three pilot stores by 17 Dec",
          "- Risk: district managers may treat the digest as surveillance",
          "- Open question: does finance need the same numbers, or a weekly rollup?"
        ].join("\n"),
        transcript: [
          "[00:14] Maya Chen: Holiday staffing reports land two days late. By then the weekend is gone.",
          "[00:58] Luis Ortega: I do not want a tour of dashboards. I want a recommendation.",
          "[01:36] Alex Rivera: Then we should not add a portal. Store managers already live in email.",
          "[02:12] Maya Chen: If it needs a new login, it will not get opened. That is the constraint.",
          "[03:01] Luis Ortega: Agreed. Pilot a Monday exception digest. Three stores, four weeks.",
          "[03:40] Maya Chen: I can name the stores by Wednesday next week.",
          "[04:18] Alex Rivera: I will draft the digest spec by Monday, including what we will not collect.",
          "[04:55] Luis Ortega: District managers will call this surveillance if we are sloppy. Put that risk in the recap.",
          "[05:27] Maya Chen: Finance will ask if they get the same numbers or a weekly rollup. I do not know yet."
        ].join("\n")
      },
      {
        id: "mtg-veloce-discovery",
        sample: true,
        title: "Veloce Robotics — plant analytics discovery",
        client: "Veloce Robotics",
        date: "2026-12-18",
        time: "13:00",
        attendees: "Kenji Watanabe, Sofia Alvarez, Alex Rivera",
        template: "Discovery Call",
        notes: [
          "- Kenji Watanabe, Head of Manufacturing: night-shift scrap spikes are unexplained",
          "- Sofia Alvarez needs the first model to run on the plant historian, not a laptop export",
          "- No camera feeds in scope — union agreement is explicit",
          "- Decision: discovery stays on downtime codes and scrap, not worker tracking",
          "- Action: Sofia to share 90 days of historian extracts by 22 Dec",
          "- Action: Alex to send a one-page scope with exclusions by 21 Dec",
          "- Risk: IT will block anything that writes back to the line controllers",
          "- Open question: who owns the scrap definition, quality or production?"
        ].join("\n"),
        transcript: [
          "[00:16] Kenji Watanabe: Night-shift scrap spikes and nobody can tell me if it is material, tooling, or the handoff.",
          "[01:02] Sofia Alvarez: Please do not ask us to export CSVs to a laptop. If it cannot read the historian, it will not last.",
          "[01:48] Alex Rivera: Understood. Read-only from the historian, no write-back to the line.",
          "[02:25] Kenji Watanabe: And no cameras. The union agreement is explicit. I will not reopen that.",
          "[03:09] Alex Rivera: Then discovery stays on downtime codes and scrap. No worker tracking.",
          "[03:51] Sofia Alvarez: I can share 90 days of extracts by Monday if the scope is written down.",
          "[04:22] Alex Rivera: I will send a one-page scope with exclusions by Sunday.",
          "[05:03] Kenji Watanabe: IT will block anything that writes to the controllers. Put that in the risks.",
          "[05:40] Sofia Alvarez: Also decide who owns the scrap definition. Quality and production still disagree."
        ].join("\n")
      },
      {
        id: "mtg-recruiting-interview",
        sample: true,
        title: "Candidate interview — Jordan Hale, VP Product",
        client: "Executive Recruiting",
        date: "2026-12-19",
        time: "11:00",
        attendees: "Jordan Hale, Alex Rivera, Nina Okonkwo",
        template: "Candidate Interview",
        notes: [
          "- Jordan Hale interviewing for VP Product at a confidential growth-stage client",
          "- Led a platform rebuild; wrote tradeoffs down instead of hiding schedule risk",
          "- Wants a 90-day plan before changing the roadmap",
          "- Nina: client needs someone who can say no to founder-driven feature requests",
          "- Decision: advance Jordan to the client panel",
          "- Action: Alex to send scorecard and interview notes to Nina by end of day",
          "- Action: Nina to schedule the panel for the week of 5 Jan",
          "- Risk: compensation band may sit below Jordan's current package",
          "- Open question: is the client willing to put the 90-day plan in the offer letter?"
        ].join("\n"),
        transcript: [
          "[00:13] Jordan Hale: Last year I led a platform rebuild that was already late when I arrived.",
          "[00:57] Alex Rivera: How did you handle a stakeholder who wanted speed over quality?",
          "[01:29] Jordan Hale: I wrote the tradeoff down, named the risk, and asked for a decision. I do not hide schedule risk in a standup.",
          "[02:18] Nina Okonkwo: The client needs a VP who can say no to founder-driven feature requests.",
          "[02:51] Jordan Hale: Then I would want a 90-day plan before changing the roadmap. Otherwise every request looks urgent.",
          "[03:34] Alex Rivera: Would you put that plan in writing for the board?",
          "[03:58] Jordan Hale: Yes. If it is not written, it is not a plan.",
          "[04:36] Nina Okonkwo: Compensation may be the hard part. I will need a range before the panel.",
          "[05:12] Alex Rivera: I will send the scorecard today. Nina, can we hold the week of 5 January?"
        ].join("\n")
      }
    ];
  }

  function defaultWorkspace() {
    var meetings = sampleMeetings().map(function (meeting) {
      meeting.brief = synthesizeBrief(meeting);
      meeting.updatedAt = new Date().toISOString();
      return meeting;
    });
    return { version: 1, meetings: meetings };
  }

  function loadWorkspace() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var fresh = defaultWorkspace();
        saveWorkspace(fresh);
        return fresh;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.meetings)) throw new Error("bad data");
      return parsed;
    } catch (err) {
      var fallback = defaultWorkspace();
      saveWorkspace(fallback);
      return fallback;
    }
  }

  function saveWorkspace(workspace) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace || { version: 1, meetings: state.meetings }));
    updateStorageIndicator();
  }

  function persist() {
    saveWorkspace({ version: 1, meetings: state.meetings });
  }

  function currentMeeting() {
    return state.meetings.find(function (m) { return m.id === state.activeMeetingId; }) || null;
  }

  function parseLines(text) {
    return String(text || "")
      .split(/\n+/)
      .map(function (line) { return line.replace(/^\s*[-*•]\s*/, "").trim(); })
      .filter(Boolean);
  }

  function parseTranscript(text) {
    return String(text || "")
      .split(/\n+/)
      .map(function (line) { return line.trim(); })
      .filter(Boolean)
      .map(function (line) {
        var match = line.match(/^\[(\d{1,2}:\d{2})\]\s*(?:([^:]+):\s*)?(.*)$/);
        if (!match) return { time: "", speaker: "", text: line, raw: line };
        return { time: match[1], speaker: (match[2] || "").trim(), text: (match[3] || "").trim(), raw: line };
      });
  }

  function attendeeNames(meeting) {
    return String(meeting.attendees || "")
      .split(",")
      .map(function (name) { return name.trim(); })
      .filter(Boolean);
  }

  function firstName(name) {
    return String(name || "").split(/\s+/)[0];
  }

  function detectOwner(text, meeting) {
    var names = attendeeNames(meeting);
    var lower = text.toLowerCase();
    for (var i = 0; i < names.length; i += 1) {
      var full = names[i].toLowerCase();
      var first = firstName(names[i]).toLowerCase();
      if (lower.indexOf(full) !== -1 || (first.length > 2 && lower.indexOf(first) !== -1)) {
        return names[i];
      }
    }
    if (/\b(i will|i'll|we will|we'll|our counsel|you:)\b/i.test(text) || /^you\b/i.test(text)) {
      return names[names.length - 1] || "You";
    }
    if (/\bcounsel\b/i.test(text)) return "Counsel";
    return names[0] || "Unassigned";
  }

  function detectDue(text, meeting) {
    var months = {
      jan: "01", january: "01", feb: "02", february: "02", mar: "03", march: "03",
      apr: "04", april: "04", may: "05", jun: "06", june: "06", jul: "07", july: "07",
      aug: "08", august: "08", sep: "09", sept: "09", september: "09", oct: "10",
      october: "10", nov: "11", november: "11", dec: "12", december: "12"
    };
    var named = text.match(/\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i);
    if (named) {
      var day = String(named[1]).padStart(2, "0");
      var month = months[named[2].toLowerCase()];
      var year = (meeting.date || todayISO()).slice(0, 4);
      return year + "-" + month + "-" + day;
    }
    var iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (iso) return iso[1];
    var base = meeting.date ? new Date(meeting.date + "T12:00:00") : new Date();
    if (/\bfriday\b/i.test(text)) {
      var add = (5 - base.getDay() + 7) % 7 || 7;
      base.setDate(base.getDate() + add);
      return base.toISOString().slice(0, 10);
    }
    if (/\bthursday\b/i.test(text)) {
      var addThu = (4 - base.getDay() + 7) % 7 || 7;
      base.setDate(base.getDate() + addThu);
      return base.toISOString().slice(0, 10);
    }
    if (/\bmonday\b/i.test(text)) {
      var addMon = (1 - base.getDay() + 7) % 7 || 7;
      base.setDate(base.getDate() + addMon);
      return base.toISOString().slice(0, 10);
    }
    if (/\bsunday\b/i.test(text)) {
      var addSun = (7 - base.getDay()) % 7 || 7;
      base.setDate(base.getDate() + addSun);
      return base.toISOString().slice(0, 10);
    }
    if (/\bwednesday\b/i.test(text)) {
      var addWed = (3 - base.getDay() + 7) % 7 || 7;
      base.setDate(base.getDate() + addWed);
      return base.toISOString().slice(0, 10);
    }
    if (/\bend of day|today\b/i.test(text)) return meeting.date || todayISO();
    if (/\bnext week\b/i.test(text)) {
      base.setDate(base.getDate() + 7);
      return base.toISOString().slice(0, 10);
    }
    return "";
  }

  function uniquePush(list, value) {
    var key = value.toLowerCase();
    if (!list.some(function (item) { return item.toLowerCase() === key; })) list.push(value);
  }

  function looksLikeAction(text) {
    if (/^follow-up from\b/i.test(text)) return false;
    if (/\bi will not\b/i.test(text)) return false;
    return /\b(action:|todo:|will send|will draft|will share|will chase|will revise|need to|please send|i will|i'll|we will|we'll|to send|to draft|to name|to schedule|to return|to revise)\b/i.test(text)
      || /^action\b/i.test(text);
  }

  function looksLikeDecision(text) {
    return /\b(decision|decided|agreed|we will start|keep the pilot|advance|discovery stays|pilot a)\b/i.test(text);
  }

  function looksLikeRisk(text) {
    return /\b(risk|slips?|block|surveillance|slow|will not|cannot|may sit|hard part)\b/i.test(text) || /\?$/.test(text) || /\bopen question\b/i.test(text);
  }

  function cleanItem(text) {
    return text
      .replace(/^(action|decision|risk|open question)\s*[:\-]\s*/i, "")
      .replace(/^(fair|understood|agreed|good)[.:]\s*/i, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function templateLead(meeting) {
    switch (meeting.template) {
      case "Client Check-In":
        return "This check-in reviewed outstanding promises for " + meeting.client + ".";
      case "Advisory Session":
        return "This advisory session produced a recommendation for " + meeting.client + ".";
      case "Candidate Interview":
        return "This interview captured evidence and next steps for the " + meeting.client + " search.";
      case "1-on-1":
        return "This 1-on-1 clarified priorities and owners.";
      default:
        return "This discovery call mapped constraints, owners, and the next written deliverable for " + meeting.client + ".";
    }
  }

  function synthesizeBrief(meeting) {
    var notes = parseLines(meeting.notes);
    var transcript = parseTranscript(meeting.transcript);
    var decisions = [];
    var risks = [];
    var actions = [];
    var citations = [];
    var previousActions = (meeting.brief && meeting.brief.actionItems) || [];

    notes.forEach(function (line) {
      if (looksLikeDecision(line)) uniquePush(decisions, cleanItem(line));
      if (looksLikeRisk(line)) uniquePush(risks, cleanItem(line));
      if (looksLikeAction(line)) {
        actions.push({
          id: uid("act"),
          text: cleanItem(line),
          owner: detectOwner(line, meeting),
          due: detectDue(line, meeting),
          done: false
        });
      }
    });

    transcript.forEach(function (row) {
      var line = (row.speaker ? row.speaker + ": " : "") + row.text;
      if (looksLikeDecision(row.text) || looksLikeDecision(line)) uniquePush(decisions, cleanItem(row.text));
      if (looksLikeRisk(row.text)) uniquePush(risks, cleanItem(row.text));
      if (looksLikeAction(row.text) || looksLikeAction(line)) {
        actions.push({
          id: uid("act"),
          text: cleanItem(row.text),
          owner: detectOwner(line, meeting),
          due: detectDue(row.text, meeting),
          done: false
        });
      }
      if (row.time && (looksLikeDecision(row.text) || looksLikeAction(row.text) || looksLikeRisk(row.text))) {
        citations.push({ time: row.time, text: row.raw });
      }
    });

    var deduped = [];
    actions.forEach(function (item) {
      var exists = deduped.some(function (other) {
        return other.text.toLowerCase() === item.text.toLowerCase();
      });
      if (!exists && item.text.length > 8) deduped.push(item);
    });

    deduped = deduped.slice(0, 8).map(function (item) {
      var prior = previousActions.find(function (old) {
        return old.text.toLowerCase() === item.text.toLowerCase();
      });
      if (prior) {
        item.done = !!prior.done;
        item.id = prior.id;
      }
      return item;
    });

    if (!decisions.length && notes.length) uniquePush(decisions, "No explicit decision was labeled; confirm the working agreement in the recap.");
    if (!risks.length) uniquePush(risks, "No explicit risk was labeled. Ask what would make the next meeting fail.");
    if (!deduped.length && notes[0]) {
      deduped.push({
        id: uid("act"),
        text: "Send a written recap of: " + notes[0],
        owner: attendeeNames(meeting).slice(-1)[0] || "You",
        due: meeting.date || todayISO(),
        done: false
      });
    }

    var summaryBits = notes.slice(0, 3).map(function (line) {
      var text = cleanItem(line);
      if (text && !/[.!?]$/.test(text)) text += ".";
      return text;
    });
    var summary = templateLead(meeting) + " " + (summaryBits.join(" ") || "Notes were thin; the brief is based on the transcript.");

    return {
      summary: summary,
      decisions: decisions.slice(0, 6),
      actionItems: deduped,
      risks: risks.slice(0, 6),
      citations: citations.slice(0, 8),
      generatedAt: new Date().toISOString()
    };
  }

  function recapEmail(meeting, tone) {
    var brief = meeting.brief || synthesizeBrief(meeting);
    var actions = (brief.actionItems || []).map(function (item) {
      return "- " + item.text + " (" + (item.owner || "Unassigned") + (item.due ? ", due " + item.due : "") + ")";
    }).join("\n");
    var decisions = (brief.decisions || []).map(function (d) { return "- " + d; }).join("\n");
    var risks = (brief.risks || []).map(function (d) { return "- " + d; }).join("\n");
    var greeting;
    var close;
    if (tone === "concise") {
      greeting = "Hello,";
      close = "Thanks.";
    } else if (tone === "executive") {
      greeting = "Hello,";
      close = "I will keep the next update equally short.";
    } else {
      greeting = "Hello all,";
      close = "Thank you for the time today. I am glad to adjust anything I have misheard.";
    }

    var intro;
    if (tone === "executive") {
      intro = "Short recap from " + meeting.title + " on " + meeting.date + ".";
    } else if (tone === "concise") {
      intro = "Recap from " + meeting.title + " (" + meeting.date + ").";
    } else {
      intro = "Thank you for the conversation on " + meeting.date + ". Here is a short recap of " + meeting.title + " so we are working from the same page.";
    }

    return [
      "Subject: Recap — " + meeting.title,
      "",
      greeting,
      "",
      intro,
      "",
      brief.summary,
      "",
      "Decisions",
      decisions || "- None recorded",
      "",
      "Action items",
      actions || "- None recorded",
      "",
      "Risks and open questions",
      risks || "- None recorded",
      "",
      close,
      "",
      "— QuietBrief local recap"
    ].join("\n");
  }

  function meetingMarkdown(meeting) {
    var brief = meeting.brief || {};
    var lines = [
      "# " + meeting.title,
      "",
      "- Client: " + meeting.client,
      "- Date: " + meeting.date + " " + meeting.time,
      "- Attendees: " + meeting.attendees,
      "- Template: " + meeting.template,
      meeting.sample ? "- Sample Data" : "",
      "",
      "## Rough notes",
      "",
      meeting.notes || "",
      "",
      "## Transcript",
      "",
      meeting.transcript || "",
      "",
      "## Executive summary",
      "",
      brief.summary || "",
      "",
      "## Key decisions",
      ""
    ];
    (brief.decisions || []).forEach(function (d) { lines.push("- " + d); });
    lines.push("", "## Action items", "");
    (brief.actionItems || []).forEach(function (item) {
      lines.push("- [" + (item.done ? "x" : " ") + "] " + item.text + " — " + (item.owner || "Unassigned") + (item.due ? " (" + item.due + ")" : ""));
    });
    lines.push("", "## Risks and open questions", "");
    (brief.risks || []).forEach(function (d) { lines.push("- " + d); });
    lines.push("", "## Client recap email", "", recapEmail(meeting, state.tone), "");
    return lines.filter(function (line, idx, arr) { return !(line === "" && arr[idx - 1] === ""); }).join("\n");
  }

  function downloadFile(filename, content, type) {
    var blob = new Blob([content], { type: type || "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        resolve();
      } catch (err) {
        reject(err);
      }
      area.remove();
    });
  }

  function allActionItems() {
    var items = [];
    state.meetings.forEach(function (meeting) {
      var list = (meeting.brief && meeting.brief.actionItems) || [];
      list.forEach(function (item) {
        items.push({
          meetingId: meeting.id,
          meetingTitle: meeting.title,
          client: meeting.client,
          item: item
        });
      });
    });
    return items;
  }

  function openActionCount() {
    return allActionItems().filter(function (row) { return !row.item.done; }).length;
  }

  function updateStorageIndicator() {
    var bytes = localStorageBytes();
    var label = "localStorage: " + formatBytes(bytes);
    if (els.storageIndicator) els.storageIndicator.textContent = label;
    if (els.privacyUsage) els.privacyUsage.textContent = formatBytes(bytes);
    if (els.privacyUsageDetail) {
      els.privacyUsageDetail.textContent = bytes + " bytes across " + localStorage.length + " key(s) in this browser.";
    }
    if (els.openActionBadge) els.openActionBadge.textContent = String(openActionCount());
  }

  function setView(view) {
    state.view = view;
    ["meetings", "workspace", "actions", "memory", "privacy"].forEach(function (name) {
      var node = $("view-" + name);
      if (node) node.hidden = name !== view;
    });
    document.querySelectorAll(".nav-item").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-view") === view || (view === "workspace" && btn.getAttribute("data-view") === "meetings"));
    });
    closeSidebar();
    if (view === "meetings") renderMeetings();
    if (view === "actions") renderActions();
    if (view === "memory") renderMemoryShell();
    if (view === "privacy") updateStorageIndicator();
    if (view === "workspace") renderWorkspace();
  }

  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".tab").forEach(function (btn) {
      var active = btn.getAttribute("data-tab") === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    $("tab-notes").hidden = tab !== "notes";
    $("tab-brief").hidden = tab !== "brief";
    $("tab-recap").hidden = tab !== "recap";
    if (tab === "brief") renderBrief();
    if (tab === "recap") renderRecap();
  }

  function renderClientFilters() {
    var counts = {};
    CLIENTS.forEach(function (c) { counts[c] = 0; });
    state.meetings.forEach(function (m) {
      counts[m.client] = (counts[m.client] || 0) + 1;
    });
    $("count-all").textContent = String(state.meetings.length);
    document.querySelector('.client-item[data-client=""]').classList.toggle("is-active", !state.clientFilter);
    els.clientList.innerHTML = CLIENTS.map(function (client) {
      var active = state.clientFilter === client ? " is-active" : "";
      return '<button type="button" class="client-item' + active + '" data-client="' + escapeHtml(client) + '">' +
        escapeHtml(client) + '<span class="count">' + (counts[client] || 0) + "</span></button>";
    }).join("");
  }

  function renderMeetings() {
    renderClientFilters();
    var list = state.meetings.filter(function (m) {
      return !state.clientFilter || m.client === state.clientFilter;
    }).sort(function (a, b) {
      return (b.date + b.time).localeCompare(a.date + a.time);
    });
    els.meetingsSubtitle.textContent = state.clientFilter
      ? state.clientFilter + " · " + list.length + " meeting(s) in this browser."
      : "Sample client meetings, stored only in this browser.";
    els.meetingGrid.innerHTML = list.map(function (meeting) {
      var open = ((meeting.brief && meeting.brief.actionItems) || []).filter(function (i) { return !i.done; }).length;
      return '<button type="button" class="meeting-card" data-open="' + escapeHtml(meeting.id) + '">' +
        (meeting.sample ? '<span class="sample-flag">Sample Data</span>' : "") +
        "<h2>" + escapeHtml(meeting.title) + "</h2>" +
        '<div class="meta-line"><span>' + escapeHtml(meeting.client) + "</span><span>" + escapeHtml(meeting.date) + " " + escapeHtml(meeting.time) + "</span><span>" + escapeHtml(meeting.template) + "</span><span>" + open + " open item(s)</span></div>" +
        "<p class=\"muted\">" + escapeHtml(excerpt((meeting.brief && meeting.brief.summary) || meeting.notes.split("\n")[0] || "No notes yet.")) + "</p>" +
        "</button>";
    }).join("");
    els.meetingsEmpty.hidden = list.length > 0;
    updateStorageIndicator();
  }

  function fillClientSelect(select, includeAll) {
    var html = includeAll ? '<option value="">All clients</option>' : "";
    CLIENTS.forEach(function (client) {
      html += '<option value="' + escapeHtml(client) + '">' + escapeHtml(client) + "</option>";
    });
    select.innerHTML = html;
  }

  function renderWorkspace() {
    var meeting = currentMeeting();
    if (!meeting) {
      setView("meetings");
      return;
    }
    fillClientSelect(els.fieldClient, false);
    els.fieldTitle.value = meeting.title || "";
    els.fieldClient.value = meeting.client || CLIENTS[0];
    els.fieldTemplate.value = meeting.template || TEMPLATES[0];
    els.fieldDate.value = meeting.date || todayISO();
    els.fieldTime.value = meeting.time || nowTime();
    els.fieldAttendees.value = meeting.attendees || "";
    els.fieldNotes.value = meeting.notes || "";
    els.fieldTranscript.value = meeting.transcript || "";
    els.workspaceSample.hidden = !meeting.sample;
    setTab(state.tab || "notes");
    updateStorageIndicator();
  }

  function renderBrief() {
    var meeting = currentMeeting();
    if (!meeting) return;
    if (!meeting.brief) {
      els.briefEmpty.hidden = false;
      els.briefContent.hidden = true;
      return;
    }
    els.briefEmpty.hidden = true;
    els.briefContent.hidden = false;
    els.briefSummary.textContent = meeting.brief.summary || "";
    els.briefDecisions.innerHTML = (meeting.brief.decisions || []).map(function (d) {
      return "<li>" + escapeHtml(d) + "</li>";
    }).join("") || "<li>None recorded.</li>";
    els.briefRisks.innerHTML = (meeting.brief.risks || []).map(function (d) {
      return "<li>" + escapeHtml(d) + "</li>";
    }).join("") || "<li>None recorded.</li>";
    els.briefCitations.innerHTML = (meeting.brief.citations || []).map(function (c) {
      return "<li><strong>" + escapeHtml(c.time) + "</strong> " + escapeHtml(c.text) + "</li>";
    }).join("") || "<li>No timestamp citations yet.</li>";
    els.briefActions.innerHTML = (meeting.brief.actionItems || []).map(function (item) {
      return '<div class="action-item' + (item.done ? " done" : "") + '">' +
        '<input type="checkbox" data-toggle-action="' + escapeHtml(item.id) + '"' + (item.done ? " checked" : "") + " />" +
        "<span>" + escapeHtml(item.text) + "</span>" +
        '<input type="text" data-owner-action="' + escapeHtml(item.id) + '" value="' + escapeHtml(item.owner || "") + '" />' +
        '<input type="date" data-due-action="' + escapeHtml(item.id) + '" value="' + escapeHtml(item.due || "") + '" />' +
        "</div>";
    }).join("") || "<p class=\"muted\">No action items yet.</p>";
  }

  function renderRecap() {
    var meeting = currentMeeting();
    if (!meeting) return;
    if (!meeting.brief) meeting.brief = synthesizeBrief(meeting);
    els.recapEmail.value = recapEmail(meeting, state.tone);
    document.querySelectorAll(".tone").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-tone") === state.tone);
    });
  }

  function renderActions() {
    fillClientSelect(els.filterClient, true);
    els.filterClient.value = state.actionClient;
    els.filterStatus.value = state.actionStatus;
    var rows = allActionItems().filter(function (row) {
      if (state.actionClient && row.client !== state.actionClient) return false;
      if (state.actionStatus === "open" && row.item.done) return false;
      if (state.actionStatus === "done" && !row.item.done) return false;
      return true;
    });
    els.actionTable.innerHTML = rows.map(function (row) {
      return '<div class="action-row' + (row.item.done ? " done" : "") + '">' +
        '<input type="checkbox" data-action-meeting="' + escapeHtml(row.meetingId) + '" data-action-id="' + escapeHtml(row.item.id) + '"' + (row.item.done ? " checked" : "") + " />" +
        '<div><div class="action-text">' + escapeHtml(row.item.text) + '</div><div class="muted">' + escapeHtml(row.client) + " · " + escapeHtml(row.item.owner || "Unassigned") + "</div></div>" +
        "<span>" + escapeHtml(row.item.due || "No date") + "</span>" +
        "<span>" + (row.item.done ? "Done" : "Open") + "</span>" +
        '<button type="button" class="jump-link" data-open="' + escapeHtml(row.meetingId) + '">Open meeting</button>' +
        "</div>";
    }).join("");
    els.actionsEmpty.hidden = rows.length > 0;
    updateStorageIndicator();
  }

  function meetingCorpus(meeting) {
    var brief = meeting.brief || {};
    return [
      meeting.title,
      meeting.client,
      meeting.attendees,
      meeting.notes,
      meeting.transcript,
      brief.summary,
      (brief.decisions || []).join("\n"),
      (brief.risks || []).join("\n"),
      (brief.actionItems || []).map(function (i) { return i.text + " " + i.owner; }).join("\n")
    ].join("\n");
  }

  function scoreText(haystack, tokens) {
    var lower = haystack.toLowerCase();
    var score = 0;
    tokens.forEach(function (token) {
      if (token.length < 3) return;
      if (lower.indexOf(token) !== -1) score += 1;
    });
    return score;
  }

  function askMemory(query) {
    var tokens = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    var hits = state.meetings.map(function (meeting) {
      var corpus = meetingCorpus(meeting);
      return { meeting: meeting, score: scoreText(corpus, tokens), corpus: corpus };
    }).filter(function (hit) { return hit.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });

    var snippets = [];
    hits.slice(0, 5).forEach(function (hit) {
      var lines = hit.corpus.split(/\n+/).filter(Boolean);
      lines.forEach(function (line) {
        var s = scoreText(line, tokens);
        if (s > 0) snippets.push({ meeting: hit.meeting, line: line.trim(), score: s });
      });
    });
    snippets.sort(function (a, b) { return b.score - a.score; });
    return { hits: hits, snippets: snippets.slice(0, 8) };
  }

  function renderMemoryShell() {
    els.memoryChips.innerHTML = MEMORY_CHIPS.map(function (chip) {
      return '<button type="button" class="chip" data-chip="' + escapeHtml(chip) + '">' + escapeHtml(chip) + "</button>";
    }).join("");
  }

  function renderMemoryResults(query) {
    var result = askMemory(query);
    if (!result.hits.length) {
      els.memoryAnswer.hidden = false;
      els.memoryAnswer.innerHTML = "<p>No local matches for <strong>" + escapeHtml(query) + "</strong>. Try a client name, a promise, or an owner.</p>";
      els.memoryResults.innerHTML = "";
      return;
    }
    var top = result.snippets.slice(0, 3).map(function (s) { return s.line; });
    els.memoryAnswer.hidden = false;
    els.memoryAnswer.innerHTML = "<h2>Local answer</h2><p>Across this browser’s notebook, the strongest matches for <strong>" +
      escapeHtml(query) + "</strong> are:</p><ul>" +
      top.map(function (line) { return "<li>" + escapeHtml(line) + "</li>"; }).join("") +
      "</ul><p class=\"muted\">This answer is extractive search over local notes, not a hosted model.</p>";
    els.memoryResults.innerHTML = result.snippets.map(function (snippet) {
      return '<article class="memory-hit">' +
        "<strong>" + escapeHtml(snippet.meeting.title) + "</strong>" +
        '<p class="muted">' + escapeHtml(snippet.meeting.client) + " · " + escapeHtml(snippet.meeting.date) + "</p>" +
        "<p>" + escapeHtml(snippet.line) + "</p>" +
        '<button type="button" class="btn btn-secondary btn-sm" data-open="' + escapeHtml(snippet.meeting.id) + '">Open source meeting</button>' +
        "</article>";
    }).join("");
  }

  function readWorkspaceFields() {
    var meeting = currentMeeting();
    if (!meeting) return;
    meeting.title = els.fieldTitle.value.trim() || "Untitled meeting";
    meeting.client = els.fieldClient.value;
    meeting.template = els.fieldTemplate.value;
    meeting.date = els.fieldDate.value;
    meeting.time = els.fieldTime.value;
    meeting.attendees = els.fieldAttendees.value;
    meeting.notes = els.fieldNotes.value;
    meeting.transcript = els.fieldTranscript.value;
    meeting.updatedAt = new Date().toISOString();
    persist();
    renderClientFilters();
  }

  function openMeeting(id) {
    stopLiveCall();
    state.activeMeetingId = id;
    state.tab = "notes";
    setView("workspace");
  }

  function createMeeting() {
    var meeting = {
      id: uid("mtg"),
      sample: false,
      title: "New meeting",
      client: state.clientFilter || CLIENTS[0],
      date: todayISO(),
      time: nowTime(),
      attendees: "",
      template: "Discovery Call",
      notes: "",
      transcript: "",
      brief: null,
      updatedAt: new Date().toISOString()
    };
    state.meetings.unshift(meeting);
    persist();
    openMeeting(meeting.id);
  }

  function enhanceActive() {
    var meeting = currentMeeting();
    if (!meeting) return;
    readWorkspaceFields();
    meeting.brief = synthesizeBrief(meeting);
    persist();
    setTab("brief");
    showToolStatus("Brief enhanced locally from notes, transcript, and the " + meeting.template + " template.");
  }

  function showToolStatus(text) {
    els.toolStatus.hidden = false;
    els.toolStatus.textContent = text;
  }

  function stopLiveCall() {
    if (state.liveTimer) {
      clearInterval(state.liveTimer);
      state.liveTimer = null;
    }
    els.btnSimulate.textContent = "Simulate Live Call";
  }

  function simulateLiveCall() {
    var meeting = currentMeeting();
    if (!meeting) return;
    if (state.liveTimer) {
      stopLiveCall();
      showToolStatus("Live call simulation stopped.");
      return;
    }
    var script = LIVE_SCRIPTS[meeting.template] || LIVE_SCRIPTS["Discovery Call"];
    state.liveIndex = 0;
    els.btnSimulate.textContent = "Stop Live Call";
    showToolStatus("Streaming timestamped transcript lines. Keep typing rough notes.");
    state.liveTimer = setInterval(function () {
      if (state.liveIndex >= script.length) {
        stopLiveCall();
        showToolStatus("Live call simulation finished.");
        return;
      }
      var line = script[state.liveIndex];
      state.liveIndex += 1;
      var current = els.fieldTranscript.value.trim();
      els.fieldTranscript.value = current ? current + "\n" + line : line;
      readWorkspaceFields();
    }, 1100);
  }

  function speechSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function toggleDictation() {
    if (!speechSupported()) {
      showToolStatus("Mic dictation is not supported in this browser. Type notes or paste a transcript instead.");
      return;
    }
    if (state.dictating && state.recognition) {
      state.recognition.stop();
      return;
    }
    var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    var recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = function (event) {
      var chunk = "";
      for (var i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) chunk += event.results[i][0].transcript + " ";
      }
      if (chunk) {
        var notes = els.fieldNotes.value;
        els.fieldNotes.value = (notes ? notes.replace(/\s*$/, "") + "\n- " : "- ") + chunk.trim();
        readWorkspaceFields();
      }
    };
    recognition.onerror = function () {
      state.dictating = false;
      els.btnDictate.textContent = "Dictate notes";
      showToolStatus("Dictation stopped. You can keep typing.");
    };
    recognition.onend = function () {
      state.dictating = false;
      els.btnDictate.textContent = "Dictate notes";
    };
    state.recognition = recognition;
    state.dictating = true;
    els.btnDictate.textContent = "Stop dictation";
    showToolStatus("Listening… speak rough notes. Audio stays in the browser speech service.");
    try {
      recognition.start();
    } catch (err) {
      state.dictating = false;
      els.btnDictate.textContent = "Dictate notes";
      showToolStatus("Could not start dictation. Type notes instead.");
    }
  }

  function exportJson() {
    downloadFile("quietbrief-backup.json", JSON.stringify({ version: 1, meetings: state.meetings }, null, 2), "application/json");
  }

  function resetSample() {
    if (!window.confirm("Reset the workspace to the five sample client meetings?")) return;
    stopLiveCall();
    var fresh = defaultWorkspace();
    state.meetings = fresh.meetings;
    persist();
    state.activeMeetingId = null;
    setView("meetings");
  }

  function clearAll() {
    if (!window.confirm("Clear all meetings from this browser? This cannot be undone unless you exported JSON.")) return;
    stopLiveCall();
    state.meetings = [];
    persist();
    state.activeMeetingId = null;
    setView("meetings");
  }

  function importJsonFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ""));
        if (!parsed || !Array.isArray(parsed.meetings)) throw new Error("Invalid backup");
        state.meetings = parsed.meetings;
        persist();
        els.importStatus.hidden = false;
        els.importStatus.textContent = "Imported " + state.meetings.length + " meeting(s) into this browser.";
        setView("meetings");
      } catch (err) {
        els.importStatus.hidden = false;
        els.importStatus.textContent = "That file is not a QuietBrief JSON backup.";
      }
    };
    reader.readAsText(file);
  }

  function openSidebar() {
    els.sidebar.classList.add("is-open");
    els.sidebarBackdrop.hidden = false;
  }

  function closeSidebar() {
    els.sidebar.classList.remove("is-open");
    els.sidebarBackdrop.hidden = true;
  }

  function bind() {
    els.storageIndicator = $("storage-indicator");
    els.openActionBadge = $("open-action-badge");
    els.clientList = $("client-list");
    els.meetingGrid = $("meeting-grid");
    els.meetingsEmpty = $("meetings-empty");
    els.meetingsSubtitle = $("meetings-subtitle");
    els.workspaceSample = $("workspace-sample");
    els.fieldTitle = $("field-title");
    els.fieldClient = $("field-client");
    els.fieldTemplate = $("field-template");
    els.fieldDate = $("field-date");
    els.fieldTime = $("field-time");
    els.fieldAttendees = $("field-attendees");
    els.fieldNotes = $("field-notes");
    els.fieldTranscript = $("field-transcript");
    els.btnSimulate = $("btn-simulate");
    els.btnDictate = $("btn-dictate");
    els.toolStatus = $("tool-status");
    els.briefEmpty = $("brief-empty");
    els.briefContent = $("brief-content");
    els.briefSummary = $("brief-summary");
    els.briefDecisions = $("brief-decisions");
    els.briefActions = $("brief-actions");
    els.briefRisks = $("brief-risks");
    els.briefCitations = $("brief-citations");
    els.recapEmail = $("recap-email");
    els.filterStatus = $("filter-status");
    els.filterClient = $("filter-client");
    els.actionTable = $("action-table");
    els.actionsEmpty = $("actions-empty");
    els.memoryChips = $("memory-chips");
    els.memoryAnswer = $("memory-answer");
    els.memoryResults = $("memory-results");
    els.privacyUsage = $("privacy-usage");
    els.privacyUsageDetail = $("privacy-usage-detail");
    els.importStatus = $("import-status");
    els.sidebar = $("sidebar");
    els.sidebarBackdrop = $("sidebar-backdrop");

    $("btn-export-json").addEventListener("click", exportJson);
    $("btn-privacy-export").addEventListener("click", exportJson);
    $("btn-reset-sample").addEventListener("click", resetSample);
    $("btn-clear-all").addEventListener("click", clearAll);
    $("btn-privacy-wipe").addEventListener("click", clearAll);
    $("btn-new-meeting").addEventListener("click", createMeeting);
    $("btn-back-meetings").addEventListener("click", function () { setView("meetings"); });
    $("btn-enhance").addEventListener("click", enhanceActive);
    $("btn-simulate").addEventListener("click", simulateLiveCall);
    $("btn-dictate").addEventListener("click", toggleDictation);
    $("btn-open-sidebar").addEventListener("click", openSidebar);
    els.sidebarBackdrop.addEventListener("click", closeSidebar);

    document.querySelectorAll(".nav-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setView(btn.getAttribute("data-view"));
      });
    });

    document.querySelector(".client-filter").addEventListener("click", function (event) {
      var btn = event.target.closest(".client-item");
      if (!btn) return;
      state.clientFilter = btn.getAttribute("data-client") || "";
      setView("meetings");
    });

    els.meetingGrid.addEventListener("click", function (event) {
      var card = event.target.closest("[data-open]");
      if (card) openMeeting(card.getAttribute("data-open"));
    });

    ["field-title", "field-client", "field-template", "field-date", "field-time", "field-attendees", "field-notes", "field-transcript"].forEach(function (id) {
      $(id).addEventListener("input", readWorkspaceFields);
      $(id).addEventListener("change", readWorkspaceFields);
    });

    document.querySelectorAll(".tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTab(btn.getAttribute("data-tab"));
      });
    });

    els.briefActions.addEventListener("change", function (event) {
      var meeting = currentMeeting();
      if (!meeting || !meeting.brief) return;
      var toggle = event.target.getAttribute("data-toggle-action");
      var owner = event.target.getAttribute("data-owner-action");
      var due = event.target.getAttribute("data-due-action");
      meeting.brief.actionItems.forEach(function (item) {
        if (toggle && item.id === toggle) item.done = event.target.checked;
        if (owner && item.id === owner) item.owner = event.target.value;
        if (due && item.id === due) item.due = event.target.value;
      });
      persist();
      renderBrief();
      updateStorageIndicator();
    });

    $("add-action-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var meeting = currentMeeting();
      if (!meeting) return;
      if (!meeting.brief) meeting.brief = synthesizeBrief(meeting);
      var text = $("new-action-text").value.trim();
      if (!text) return;
      meeting.brief.actionItems.push({
        id: uid("act"),
        text: text,
        owner: $("new-action-owner").value.trim() || "Unassigned",
        due: $("new-action-due").value,
        done: false
      });
      $("new-action-text").value = "";
      $("new-action-owner").value = "";
      $("new-action-due").value = "";
      persist();
      renderBrief();
    });

    document.querySelectorAll(".tone").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.tone = btn.getAttribute("data-tone");
        renderRecap();
      });
    });

    $("btn-copy-email").addEventListener("click", function () {
      copyText(els.recapEmail.value).then(function () {
        $("copy-status").hidden = false;
      }).catch(function () {
        $("copy-status").hidden = false;
        $("copy-status").textContent = "Copy failed. Select the email text and copy it manually.";
      });
    });

    $("btn-export-md").addEventListener("click", function () {
      var meeting = currentMeeting();
      if (!meeting) return;
      readWorkspaceFields();
      var slug = (meeting.title || "meeting").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      downloadFile(slug + ".md", meetingMarkdown(meeting), "text/markdown");
    });

    els.filterStatus.addEventListener("change", function () {
      state.actionStatus = els.filterStatus.value;
      renderActions();
    });
    els.filterClient.addEventListener("change", function () {
      state.actionClient = els.filterClient.value;
      renderActions();
    });
    els.actionTable.addEventListener("change", function (event) {
      var meetingId = event.target.getAttribute("data-action-meeting");
      var actionId = event.target.getAttribute("data-action-id");
      if (!meetingId || !actionId) return;
      var meeting = state.meetings.find(function (m) { return m.id === meetingId; });
      if (!meeting || !meeting.brief) return;
      meeting.brief.actionItems.forEach(function (item) {
        if (item.id === actionId) item.done = event.target.checked;
      });
      persist();
      renderActions();
    });
    els.actionTable.addEventListener("click", function (event) {
      var jump = event.target.closest("[data-open]");
      if (jump) openMeeting(jump.getAttribute("data-open"));
    });

    $("memory-form").addEventListener("submit", function (event) {
      event.preventDefault();
      renderMemoryResults($("memory-query").value.trim());
    });
    els.memoryChips.addEventListener("click", function (event) {
      var chip = event.target.closest("[data-chip]");
      if (!chip) return;
      $("memory-query").value = chip.getAttribute("data-chip");
      renderMemoryResults(chip.getAttribute("data-chip"));
    });
    els.memoryResults.addEventListener("click", function (event) {
      var jump = event.target.closest("[data-open]");
      if (jump) openMeeting(jump.getAttribute("data-open"));
    });

    $("import-json").addEventListener("change", function (event) {
      var file = event.target.files && event.target.files[0];
      if (file) importJsonFile(file);
      event.target.value = "";
    });
  }

  function init() {
    bind();
    var workspace = loadWorkspace();
    state.meetings = workspace.meetings;
    if (!speechSupported()) {
      els.btnDictate.title = "Dictation is unavailable in this browser";
    }
    setView("meetings");
    updateStorageIndicator();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
