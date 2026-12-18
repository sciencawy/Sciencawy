(function () {
  "use strict";

  /* ============================================================
     مساعد ساينساوي المحلي
     - يبحث في دروس المقرر المنشورة ويجمع 3–5 مقاطع ذات صلة.
     - يفهم نوع السؤال وأسئلة المتابعة القصيرة داخل نفس الجلسة.
     - يبني إجابة منظمة من محتوى المقرر فقط، مع كل المصادر.
     - لو خدمة API الذكية متصلة تُستخدم أولًا، والمحلي fallback
       ذكي لو الخدمة وقعت أو الحصة اليومية خلصت.
     ============================================================ */

  var CONCEPTS = [
    ["dna", "DNA", ["dna", "الحمض النووي الريبوزي منقوص الاكسجين", "دي ان ايه"]],
    ["rna", "RNA", ["rna", "الحمض النووي الريبوزي", "ار ان ايه"]],
    ["mrna", "mRNA", ["mrna", "messenger rna", "الرنا الرسول", "rna الرسول"]],
    ["trna", "tRNA", ["trna", "transfer rna", "الرنا الناقل", "rna الناقل"]],
    ["rrna", "rRNA", ["rrna", "ribosomal rna", "الرنا الريبوسومي"]],
    ["pcr", "PCR", ["pcr", "تفاعل البوليميراز المتسلسل", "تضخيم dna في المختبر"]],
    ["rt-pcr", "RT-PCR", ["rt-pcr", "rt pcr", "النسخ العكسي", "reverse transcription"]],
    ["qpcr", "qPCR", ["qpcr", "real-time pcr", "real time pcr", "pcr الكمي", "الكمي اللحظي"]],
    ["replication", "تضاعف DNA", ["replication", "تضاعف", "نسخ dna داخل الخليه", "semiconservative", "شبه محافظ"]],
    ["transcription", "النسخ", ["transcription", "النسخ", "نسخ الجين", "صنع rna"]],
    ["translation", "الترجمة", ["translation", "الترجمه", "صنع البروتين", "تخليق البروتين"]],
    ["enzyme", "الإنزيمات", ["enzyme", "enzymes", "انزيم", "الانزيمات"]],
    ["primer", "البادئ", ["primer", "primers", "بادئ", "البادئات", "بوادئ"]],
    ["polymerase", "البوليميراز", ["polymerase", "بوليميراز", "taq"]],
    ["ligase", "DNA ligase", ["ligase", "ليجاز", "الليجاز", "وصل قطع اوكازاكي", "غلق الشقوق"]],
    ["helicase", "Helicase", ["helicase", "هيليكاز", "فك الشريطين", "فصل الشريطين"]],
    ["primase", "Primase", ["primase", "برايماز", "صنع بادئ rna"]],
    ["gel", "الفصل الكهربائي", ["gel electrophoresis", "electrophoresis", "الفصل الكهربائي", "الجل", "هلام"]],
    ["agarose", "الأجاروز", ["agarose", "اجاروز", "الأجاروز"]],
    ["page", "PAGE", ["page", "sds-page", "sds page", "بولي اكريلاميد", "polyacrylamide"]],
    ["blot", "اللطخات", ["blot", "blots", "blotting", "لطخه", "اللطخات", "اللطخة"]],
    ["southern", "Southern blot", ["southern"]],
    ["northern", "Northern blot", ["northern"]],
    ["western", "Western blot", ["western"]],
    ["eastern", "Eastern blot", ["eastern"]],
    ["mutation", "الطفرات", ["mutation", "mutations", "طفره", "الطفرات", "mutagen"]],
    ["frameshift", "طفرة إزاحة الإطار", ["frameshift", "ازاحه الاطار", "إزاحة الإطار"]],
    ["gene", "الجين", ["gene", "genes", "جين", "الجينات"]],
    ["genome", "الجينوم", ["genome", "جينوم", "الماده الوراثيه كلها"]],
    ["chromatin", "الكروماتين", ["chromatin", "كروماتين", "histone", "هيستون", "nucleosome", "نيوكليوسوم"]],
    ["nucleotide", "النيوكليوتيد", ["nucleotide", "نيوكليوتيد", "nucleoside", "نيوكليوسيد"]],
    ["codon", "الكودون", ["codon", "كودون", "الشفره الوراثيه", "genetic code"]],
    ["anticodon", "الأنتي كودون", ["anticodon", "انتي كودون", "مضاد الكودون"]],
    ["ribosome", "الريبوسوم", ["ribosome", "ريبوسوم", "الريبوسومات"]],
    ["protein", "البروتين", ["protein", "proteins", "بروتين", "البروتينات", "عديد الببتيد"]],
    ["plasmid", "البلازميد", ["plasmid", "بلازميد", "البلازميدات", "vector", "ناقل"]],
    ["cloning", "الاستنساخ الجزيئي", ["cloning", "استنساخ", "الاستنساخ الجزيئي"]],
    ["restriction", "إنزيمات القطع المحدد", ["restriction enzyme", "restriction enzymes", "انزيمات القطع", "ecori", "sticky ends", "النهايات اللزجه"]],
    ["sequencing", "تسلسل DNA", ["sequencing", "تسلسل", "sanger", "سانجر", "ddntp"]],
    ["microarray", "المصفوفات الدقيقة", ["microarray", "المصفوفات الدقيقه", "مصفوفه دقيقه"]],
    ["splicing", "التضفير", ["splicing", "تضفير", "التضفير", "intron", "انترون", "exon", "اكسون"]],
    ["promoter", "المحفز", ["promoter", "محفز", "tata box", "صندوق tata"]],
    ["template", "الشريط القالب", ["template strand", "الشريط القالب", "قالب", "coding strand", "الشريط المشفر"]],
    ["leading", "الشريط القائد", ["leading strand", "الشريط القائد"]],
    ["lagging", "الشريط المتأخر", ["lagging strand", "الشريط المتاخر", "okazaki", "اوكازاكي"]],
    ["telomere", "التيلومير", ["telomere", "تيلومير", "telomerase", "تيلوميراز"]],
    ["repair", "إصلاح DNA", ["dna repair", "اصلاح dna", "proofreading", "التدقيق", "mismatch", "excision"]],
    ["tm", "درجة انصهار البادئ Tm", ["tm", "درجه الانصهار", "درجة انصهار البادئ", "melting temperature", "حساب tm"]],
    ["master-mix", "المزيج الرئيسي", ["master mix", "المزيج الرئيسي"]],
    ["antibody", "الأجسام المضادة", ["antibody", "antibodies", "جسم مضاد", "الاجسام المضاده", "probe", "مسبار"]],
    ["extraction", "استخلاص DNA", ["dna extraction", "استخلاص dna", "استخلاص الحمض النووي", "a260"]],
    ["griffith", "تجربة جريفيث", ["griffith", "جريفيث", "transformation", "التحول البكتيري"]],
    ["hershey", "تجربة هيرشي وتشيس", ["hershey", "هيرشي", "chase", "تشيس", "bacteriophage", "عاثيه"]],
    ["chargaff", "قواعد تشارجاف", ["chargaff", "تشارجاف", "base pairing", "الازدواج القاعدي"]],
    ["double-helix", "اللولب المزدوج", ["double helix", "اللولب المزدوج", "antiparallel", "متعاكس الاتجاه"]],
    ["central-dogma", "العقيدة المركزية", ["central dogma", "العقيده المركزيه", "من الجين الي البروتين"]],
    ["targeting", "توجيه البروتين", ["signal peptide", "ببتيد الاشاره", "توجيه البروتين", "srp"]],
    ["denaturation", "فك الارتباط", ["denaturation", "فك الارتباط", "annealing", "ارتباط البادئات", "extension", "الاطاله"]],
    ["haltere", "Haltere", ["haltere", "halteres", "دبوس التوازن"]],
    ["elytra", "Elytra", ["elytra", "elytron", "الاغمده", "الأغمدة"]],
    ["antennae", "Antennae", ["antenna", "antennae", "قرون الاستشعار", "قرن الاستشعار"]],
    ["mouthparts", "Mouthparts", ["mouthparts", "اجزاء الفم", "أجزاء الفم", "proboscis", "الخرطوم"]],
    ["metamorphosis", "Metamorphosis", ["metamorphosis", "التحول", "pupa", "العذراء", "larva", "اليرقه"]],
    ["tracheae", "Tracheae", ["trachea", "tracheae", "القصبات الهوائيه", "spiracles", "الثغور التنفسيه"]],
    ["hemolymph", "Hemolymph", ["hemolymph", "الهيموليمف", "dorsal vessel", "الوعاء الظهري"]],
    ["cuticle", "Cuticle", ["cuticle", "الكيوتيكل", "integument", "epicuticle"]],
    ["compound-eye", "Compound eye", ["compound eye", "العين المركبه", "ommatidia", "ocelli", "العوينات"]],
    ["cerci", "Cerci", ["cerci", "القرون الشرجيه", "ovipositor", "اله وضع البيض"]],
  ].map(function (c) {
    return { id: c[0], label: c[1], aliases: c[2] };
  });

  var STOP = {};
  ("ما ماذا كيف لماذا ليه هل في من الى علي عن هو هي التي الذي بين عند بعد قبل مع او ثم " +
   "ده دي دا ذلك تلك هذا هذه ان أن إن لو اذا عندما كل أي اي شيء حاجه يعني عايز عاوز اريد " +
   "اشرح شرح عرف تعريف قارن مقارنه الفرق اذكر عدد وضح بين وظيفه دور اهميه خطوات طريقه " +
   "يحدث يحصل يكون تكون كان كانت يتم تم قد لقد لا لم لن ما هو هي " +
   "the what how why is are of in to a an and or between difference compare explain define function role steps")
    .split(/\s+/).forEach(function (w) { STOP[normalize(w)] = 1; });

  function normalize(text) {
    return String(text == null ? "" : text)
      .toLowerCase()
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[إأآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[^a-z0-9\u0600-\u06ff'+\-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stem(word) {
    var w = normalize(word);
    if (/^[a-z0-9'+\-]+$/.test(w)) {
      return w.replace(/ies$/, "y").replace(/(ses|xes|zes|ches|shes)$/, function (m) { return m.slice(0, -2); })
        .replace(/s$/, "");
    }
    w = w.replace(/^(وال|فال|بال|كال|لل|ال)/, "");
    if (w.length > 4) w = w.replace(/^(و|ف|ب|ل)/, "");
    if (w.length > 5) w = w.replace(/(هما|هم|هن|ها|كم|نا|ني|ات|ين|ون|ان)$/, "");
    if (w.length > 4) w = w.replace(/ه$/, "");
    return w;
  }

  function rawTokens(text) {
    return normalize(text).split(/\s+/).filter(Boolean);
  }

  function contentTokens(text) {
    var seen = {}, out = [];
    rawTokens(text).forEach(function (w) {
      var s = stem(w);
      if (s.length < 2 || STOP[w] || STOP[s] || seen[s]) return;
      seen[s] = 1;
      out.push(s);
    });
    return out;
  }

  function detectLanguage(text, fallback) {
    var value = String(text || "");
    var arabic = (value.match(/[\u0600-\u06ff]/g) || []).length;
    var latinWords = (value.match(/[A-Za-z]{2,}/g) || [])
      .filter(function (w) { return !/^(dna|rna|mrna|trna|rrna|pcr|tm|page|sds|atp)$/i.test(w); }).length;
    if (arabic >= 3 && arabic >= latinWords * 2) return "ar";
    if (latinWords >= 2 && arabic < 3) return "en";
    if (arabic > 0 && latinWords === 0) return "ar";
    return fallback === "en" ? "en" : "ar";
  }

  var STRINGS = {
    ar: {
      summary: "خلاصة الدرس", objective: "هدف الدرس", key: "نقطة مفتاحية", mistake: "خطأ شائع",
      table: "جدول", direct: { define: "التعريف ببساطة", compare: "الخلاصة أولًا", steps: "الفكرة قبل الخطوات", why: "الإجابة المباشرة", function: "الوظيفة باختصار", whatif: "اللي هيحصل باختصار", list: "الخلاصة أولًا", explain: "الخلاصة المباشرة" },
      more: "نكمل الشرح", example: "مثال من المقرر", summaryHeading: "الملخص",
      explanation: "الشرح المبسط", moreDetails: "تفاصيل إضافية من الدروس",
      compareTable: "المقارنة في جدول", steps: "الخطوات مرتبة", tableHeading: "جدول يلخص الموضوع",
      tm: "حساب Tm عمليًا", application: "تطبيق سريع تتأكد بيه", mistakes: "انتبه للأخطاء الشائعة",
      needFirst: "محتاج سؤالًا أول",
      needFirstText: "اسألني الأول عن موضوع من المقرر، وبعدها أقدر أكمل معاك بأسئلة زي «اشرح أكتر» أو «اديني مثال» أو «قارن بينهم».",
      suggestions: ["اشرح أكتر", "اديني مثال", "لخصها في نقاط"],
      compareSuggestion: "قارن بينهم", mistakesSuggestion: "إيه الأخطاء الشائعة؟",
      starterSuggestions: ["ما وظيفة DNA ligase؟", "قارن بين تضاعف DNA وPCR", "اشرح خطوات PCR وحساب Tm"]
    },
    en: {
      summary: "Lesson summary", objective: "Lesson objective", key: "Key point", mistake: "Common mistake",
      table: "Table", direct: { define: "Definition in simple terms", compare: "Bottom line first", steps: "The idea before the steps", why: "Direct answer", function: "Function in brief", whatif: "What happens, in brief", list: "Bottom line first", explain: "Direct summary" },
      more: "Let's continue", example: "Example from the course", summaryHeading: "Summary",
      explanation: "Simple explanation", moreDetails: "More detail from the lessons",
      compareTable: "Comparison table", steps: "Steps in order", tableHeading: "Summary table",
      tm: "Calculating Tm in practice", application: "Quick application check", mistakes: "Watch out for common mistakes",
      needFirst: "Ask a first question",
      needFirstText: "Ask me about a course topic first, then you can follow up with short questions like “Explain more”, “Give me an example”, or “Compare them”.",
      suggestions: ["Explain more", "Give me an example", "Summarize in bullet points"],
      compareSuggestion: "Compare them", mistakesSuggestion: "What are the common mistakes?",
      starterSuggestions: ["What is the function of DNA ligase?", "Compare DNA replication and PCR", "Explain the PCR steps and Tm calculation"]
    }
  };

  function detectConcepts(text) {
    var n = " " + normalize(text) + " ";
    var found = [];
    CONCEPTS.forEach(function (concept) {
      var hit = concept.aliases.some(function (alias) {
        var a = normalize(alias);
        if (!a) return false;
        var escaped = a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (a.length <= 3 && /^[a-z0-9'\-]+$/.test(a)) {
          return new RegExp("(^|[^a-z0-9])" + escaped + "([^a-z0-9]|$)").test(n);
        }
        return new RegExp("(^|\\s)(ال|وال|بال|فال)?" + escaped + "(\\s|$|[؟?.,:؛])").test(n) ||
          n.indexOf(" " + a + " ") !== -1;
      });
      if (hit) found.push(concept);
    });
    return found;
  }

  function detectIntent(question) {
    var q = normalize(question);
    if (/(قارن|مقارنه|الفرق بين|فرق بين|اوجه الشبه|اوجه الاختلاف|compare|comparison|differences? between|versus|\bvs\b)/.test(q)) return "compare";
    if (/(خطوات|ازاي|كيف|طريقه|مراحل|ترتيب|احسب|حساب|معادله|steps|how does|how do|how is|calculate|calculation|formula|process)/.test(q)) return "steps";
    if (/(ليه|لماذا|علل|سبب|اسباب|ما اهميه|اهميه|why|reason|importance)/.test(q)) return "why";
    if (/(وظيفه|دور|يعمل ايه|بيعمل ايه|مسؤول عن|مسئول عن|function|role of|what does .* do)/.test(q)) return "function";
    if (/(ماذا يحدث|ايه اللي يحصل|لو غاب|لو توقف|لو حصل|عند غياب|نتيجه|what happens|what if|effect of)/.test(q)) return "whatif";
    if (/(اذكر|عدد|ما هي انواع|انواع|مكونات|عناصر|list|types of|components|ingredients)/.test(q)) return "list";
    if (/(ما هو|ما هي|عرّف|عرف|تعريف|المقصود|يعني ايه|معني|what is|what are|define|definition|meaning of)/.test(q)) return "define";
    return "explain";
  }

  function detectFollowup(question) {
    var q = normalize(question);
    if (q.length > 90) return null;
    if (/^(اشرح اكتر|اشرح اكثر|وضح اكتر|وضح اكثر|كمل|اكمل|تفاصيل اكتر|زود شرح|مش فاهم|بسطها|بسط اكتر)/.test(q)) return "more";
    if (/^(اديني مثال|اعطني مثال|مثال|مثال علي كده|مثال تطبيقي)/.test(q)) return "example";
    if (/^(قارن بينهم|قارن بينهما|الفرق بينهم|الفرق بينهما|قارنهم)/.test(q)) return "compare";
    if (/^(لخص|لخصها|الخلاصه|ملخص|في نقاط)/.test(q)) return "summary";
    if (/^(ايه الاخطاء|الأخطاء الشائعة|الاخطاء الشائعه|اخطاء شائعه|انتبه لايه)/.test(q)) return "mistakes";
    if (/^(ليه|لماذا|ازاي|كيف|وبعدين|ثم ماذا|يعني ايه)$/.test(q)) return "more";
    if (/^(explain more|more detail|more details|continue|go on|simplify|i don'?t understand)$/.test(q)) return "more";
    if (/^(give me an example|an example|example|example please)$/.test(q)) return "example";
    if (/^(compare them|difference between them|compare the two)$/.test(q)) return "compare";
    if (/^(summarize|summarise|summary|in bullet points|bullet points)$/.test(q)) return "summary";
    if (/^(common mistakes|what are the common mistakes|mistakes to avoid)$/.test(q)) return "mistakes";
    return null;
  }

  function splitSentences(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .split(/(?<=[.!؟?])\s+|(?<=؛)\s+|\n+/)
      .map(function (s) { return s.replace(/^[•\-–]\s*/, "").trim(); })
      .filter(function (s) { return s.length > 12; });
  }

  function buildChunks(data, lang) {
    if (data && data._assistantChunks && data._assistantChunks[lang]) return data._assistantChunks[lang];
    var L = STRINGS[lang] || STRINGS.ar;
    var chunks = [];
    (data.lessons || []).forEach(function (lesson) {
      function add(type, heading, text, extra) {
        if (!text || !String(text).trim()) return;
        var chunk = {
          key: lesson.id + ":" + type + ":" + chunks.length,
          lesson: lesson,
          type: type,
          heading: heading || lesson.title,
          text: String(text).trim()
        };
        if (extra) Object.keys(extra).forEach(function (k) { chunk[k] = extra[k]; });
        chunk.hay = normalize([lesson.title, lesson.keywords || "", chunk.heading, chunk.text].join(" "));
        chunk.titleHay = normalize(lesson.title + " " + (lesson.keywords || ""));
        chunk.headingHay = normalize(chunk.heading);
        chunk.concepts = detectConcepts(
          chunk.type === "table" || chunk.type === "table-row"
            ? chunk.heading + " " + chunk.text
            : lesson.title + " " + chunk.heading + " " + chunk.text
        ).map(function (c) { return c.id; });
        chunks.push(chunk);
      }
      add("summary", L.summary, lesson.summary);
      add("objective", L.objective, lesson.objective);
      (lesson.sections || []).forEach(function (s) { add("section", s[0], s[1]); });
      (lesson.key || []).forEach(function (k) { add("key", L.key, k); });
      (lesson.terms || []).forEach(function (t) { add("term", t[0], t[0] + ": " + t[1]); });
      if (lesson.table && lesson.table.rows) {
        add("table", L.table + ": " + lesson.title,
          lesson.table.rows.map(function (r) { return r.join(" — "); }).join(". "),
          { table: lesson.table });
        lesson.table.rows.forEach(function (r) {
          add("table-row", lesson.table.headers ? lesson.table.headers.join(" / ") : "جدول", r.join(" — "));
        });
      }
      (lesson.mistakes || []).forEach(function (m) { add("mistake", L.mistake, m); });
      (lesson.quick || []).forEach(function (q) {
        add("quick", q[0], q[0] + " " + q[1], { question: q[0], answer: q[1] });
      });
    });
    if (data) {
      data._assistantChunks = data._assistantChunks || {};
      data._assistantChunks[lang] = chunks;
    }
    return chunks;
  }

  function queryWeights(question, concepts) {
    var weights = {};
    contentTokens(question).forEach(function (t) { weights[t] = Math.max(weights[t] || 0, 1); });
    concepts.forEach(function (concept) {
      concept.aliases.forEach(function (alias) {
        contentTokens(alias).forEach(function (t) {
          weights[t] = Math.max(weights[t] || 0, 0.62);
        });
      });
    });
    return weights;
  }

  function scoreChunk(chunk, ctx) {
    var score = 0, matched = 0, conceptHits = 0;
    Object.keys(ctx.weights).forEach(function (token) {
      var weight = ctx.weights[token];
      var inText = chunk.hay.indexOf(token) !== -1;
      var inTitle = chunk.titleHay.indexOf(token) !== -1;
      var inHeading = chunk.headingHay.indexOf(token) !== -1;
      if (inText) { score += weight * (token.length > 5 ? 2.4 : 1.7); matched += weight; }
      if (inTitle) score += weight * 2.2;
      if (inHeading) score += weight * 1.8;
    });
    ctx.concepts.forEach(function (concept) {
      if (chunk.concepts.indexOf(concept.id) !== -1) { score += 5; conceptHits++; }
    });
    if (ctx.concepts.length > 1 && conceptHits > 1) score += 4 * (conceptHits - 1);

    var typeBoost = {
      define: { term: 5, summary: 4, section: 2.5, key: 2 },
      explain: { section: 4, summary: 3, key: 2.5, table: 1.5 },
      compare: { table: 6, section: 4, key: 3, summary: 2.5 },
      steps: { table: 6, section: 4.5, "table-row": 3, key: 2 },
      why: { quick: 5, section: 4, key: 2.5, summary: 2 },
      function: { "table-row": 6, table: 4, section: 4, term: 3, key: 2 },
      list: { table: 6, key: 4, section: 3, "table-row": 3 },
      whatif: { quick: 5, mistake: 4, section: 4, key: 2.5 }
    }[ctx.intent] || {};
    score += typeBoost[chunk.type] || 0;

    var n = normalize(chunk.text);
    if (ctx.intent === "why" && /(لان|بسبب|لذلك|نتيجه|حتي|كي)/.test(n)) score += 3;
    if (ctx.intent === "steps" && /(اولا|ثم|بعد|اخيرا|خطوه|دوره|مرحله|\d+\s*°|درجه)/.test(n)) score += 3;
    if (ctx.intent === "compare" && /(بينما|اما|في المقابل|علي العكس|الفرق)/.test(n)) score += 3;
    if (ctx.followup === "example" && (chunk.type === "quick" || /(مثال|مثلا|تطبيق|احسب|معادله)/.test(n))) score += 7;
    if (ctx.followup === "mistakes" && chunk.type === "mistake") score += 9;
    if (ctx.followup === "summary" && (chunk.type === "summary" || chunk.type === "key")) score += 7;
    if (ctx.followup === "more" && ctx.usedKeys && ctx.usedKeys[chunk.key]) score *= 0.42;
    if (ctx.contextLessonIds && ctx.contextLessonIds[chunk.lesson.id]) score += 2.5;
    if (ctx.concepts.length && conceptHits === 0) score *= 0.52;

    chunk._score = score;
    chunk._matched = matched;
    chunk._conceptHits = conceptHits;
    return chunk;
  }

  function selectChunks(scored, ctx) {
    var sorted = scored.slice().sort(function (a, b) { return b._score - a._score; });
    if (!sorted.length || sorted[0]._score < 7) return [];
    var selected = [], lessonCount = {}, typeCount = {};

    function take(chunk) {
      if (!chunk || selected.indexOf(chunk) !== -1) return;
      selected.push(chunk);
      lessonCount[chunk.lesson.id] = (lessonCount[chunk.lesson.id] || 0) + 1;
      typeCount[chunk.type] = (typeCount[chunk.type] || 0) + 1;
    }

    if (ctx.intent === "compare" && ctx.concepts.length > 1) {
      ctx.concepts.slice(0, 4).forEach(function (concept) {
        var candidates = sorted.filter(function (c) { return c.concepts.indexOf(concept.id) !== -1; })
          .sort(function (a, b) {
            function titleHit(c) {
              return concept.aliases.some(function (alias) {
                return c.titleHay.indexOf(normalize(alias)) !== -1;
              }) ? 1 : 0;
            }
            return titleHit(b) - titleHit(a) || b._score - a._score;
          });
        take(candidates.filter(function (c) {
          return c.type === "summary" || c.type === "section" || c.type === "key";
        })[0] || candidates.filter(function (c) {
          return c.type !== "table" && c.type !== "table-row";
        })[0] || candidates[0]);
      });
    }
    take(sorted[0]);

    var target = ctx.intent === "define" ? 3 : 4;
    while (selected.length < target) {
      var best = null, bestAdjusted = -1;
      sorted.forEach(function (chunk) {
        if (selected.indexOf(chunk) !== -1) return;
        if (chunk._score < Math.max(8, sorted[0]._score * 0.42)) return;
        var adjusted = chunk._score
          * Math.pow(0.82, lessonCount[chunk.lesson.id] || 0)
          * Math.pow(0.9, typeCount[chunk.type] || 0);
        if (adjusted > bestAdjusted) { bestAdjusted = adjusted; best = chunk; }
      });
      if (!best) break;
      take(best);
    }
    return selected.sort(function (a, b) { return b._score - a._score; });
  }

  function bestSentences(chunk, ctx, max) {
    var sentences = splitSentences(chunk.text);
    if (!sentences.length) sentences = [chunk.text];
    var ranked = sentences.map(function (sentence, index) {
      var n = normalize(sentence), score = Math.max(0, 2 - index * 0.35);
      Object.keys(ctx.weights).forEach(function (token) {
        if (n.indexOf(token) !== -1) score += ctx.weights[token] * 2;
      });
      ctx.concepts.forEach(function (concept) {
        var hit = concept.aliases.some(function (alias) {
          return n.indexOf(normalize(alias)) !== -1;
        });
        if (hit) score += 3;
      });
      if (ctx.intent === "why" && /(لان|بسبب|لذلك|نتيجه)/.test(n)) score += 3;
      return { sentence: sentence, score: score, index: index };
    }).sort(function (a, b) { return b.score - a.score || a.index - b.index; });
    return ranked.slice(0, max || 2)
      .sort(function (a, b) { return a.index - b.index; })
      .map(function (x) { return x.sentence; });
  }

  function dedupeItems(items) {
    var seen = {}, out = [];
    items.forEach(function (item) {
      var key = normalize(typeof item === "string" ? item : item.text).slice(0, 110);
      if (!key || seen[key]) return;
      seen[key] = 1;
      out.push(item);
    });
    return out;
  }

  function relevantTable(selected, ctx) {
    var tables = selected.filter(function (c) { return c.type === "table" && c.table; })
      .sort(function (a, b) { return b._conceptHits - a._conceptHits || b._score - a._score; });
    if (!tables.length) return null;
    if (ctx.intent === "compare") {
      return tables.filter(function (t) {
        var headerText = normalize((t.table.headers || []).join(" "));
        var rowText = normalize(t.table.rows.map(function (r) { return r.join(" "); }).join(" "));
        var headerHit = ctx.concepts.some(function (concept) {
          return concept.aliases.some(function (alias) { return headerText.indexOf(normalize(alias)) !== -1; });
        });
        var rowHits = ctx.concepts.filter(function (concept) {
          return concept.aliases.some(function (alias) { return rowText.indexOf(normalize(alias)) !== -1; });
        }).length;
        return headerHit || rowHits >= 2;
      })[0] || null;
    }
    if (ctx.intent === "steps" || ctx.intent === "list" || ctx.intent === "function") return tables[0];
    return null;
  }

  function tmCalculation(question, lang) {
    var seqMatch = String(question || "").toUpperCase().match(/\b[ACGT]{8,60}\b/);
    var lines = lang === "en" ? [
      "For short primers: Tm = 4 × (G + C) + 2 × (A + T) °C.",
      "The annealing temperature is usually about 3–5 °C below the primer Tm."
    ] : [
      "للبادئات القصيرة: Tm = 4 × (G + C) + 2 × (A + T) درجة مئوية.",
      "درجة حرارة ارتباط البادئات Annealing تكون غالبًا أقل من Tm بنحو 3–5 درجات مئوية."
    ];
    if (seqMatch) {
      var seq = seqMatch[0];
      var gc = (seq.match(/[GC]/g) || []).length;
      var at = (seq.match(/[AT]/g) || []).length;
      var tm = 4 * gc + 2 * at;
      lines.push(lang === "en"
        ? "For your sequence " + seq + ": G+C = " + gc + " and A+T = " + at +
          ", so Tm = 4×" + gc + " + 2×" + at + " = " + tm + " °C, with annealing around " +
          (tm - 5) + "–" + (tm - 3) + " °C."
        : "للتسلسل اللي كتبته " + seq + ": عدد G+C = " + gc + " وعدد A+T = " + at +
          "، إذن Tm = 4×" + gc + " + 2×" + at + " = " + tm + "°م، والارتباط التقريبي " +
          (tm - 5) + "–" + (tm - 3) + "°م.");
    }
    return lines;
  }

  // سؤال تلخيص عام عن المقرر كله، زي «اشرحلى المقرر باختصار فى 5 جمل».
  // ده لازم يتجاوب من الدروس محليًا بشكل منظم، مش يترفض ولا يتعامل كمتابعة.
  function detectCourseSummary(question) {
    var q = normalize(question);
    var ar = /(اشرح|لخص|ملخص|نظره عامه|نبذه|عرض عام|فكره عامه|باختصار)/.test(q) &&
      /(المقرر|الماده|الكورس|المنهج)/.test(q);
    var en = /\b(summarize|summarise|summary|overview|explain|describe)\b/.test(q) &&
      /\b(course|subject|syllabus)\b/.test(q);
    if (!ar && !en) return null;
    var count = 6;
    var digit = q.match(/(\d+)\s*(جمل|جمله|نقاط|نقطه|sentences?|points?|lines?)/);
    if (digit) count = parseInt(digit[1], 10);
    else {
      var words = { "ثلاث": 3, "تلات": 3, "اربع": 4, "خمس": 5, "خمسه": 5, "ست": 6, "سته": 6,
        "سبع": 7, "ثمان": 8, "تمان": 8, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8 };
      Object.keys(words).forEach(function (w) {
        if (new RegExp("(^|\\s)" + w + "(\\s|$)").test(q)) count = words[w];
      });
    }
    if (!isFinite(count)) count = 6;
    return { count: Math.max(3, Math.min(8, count)) };
  }

  function courseSummaryAnswer(data, question, lang, count) {
    var lessons = (data.lessons || []).slice().sort(function (a, b) {
      return (a.order || 0) - (b.order || 0);
    });
    if (!lessons.length) return null;
    var picked = [], seen = {};
    for (var i = 0; i < count; i++) {
      var idx = count === 1 ? 0 : Math.round(i * (lessons.length - 1) / (count - 1));
      if (!seen[idx]) { seen[idx] = 1; picked.push(lessons[idx]); }
    }
    var bullets = picked.map(function (lesson) {
      var sentence = splitSentences(lesson.summary)[0] || lesson.summary || lesson.objective || "";
      return { label: lesson.title, text: sentence };
    });
    var courseTitle = data.course && data.course.title ? data.course.title : "";
    var heading = lang === "en"
      ? (courseTitle ? courseTitle + " in " : "The course in ") + bullets.length + " points"
      : (courseTitle ? courseTitle + " في " : "المقرر في ") + bullets.length + " نقاط";
    var blocks = [
      { heading: heading, bullets: bullets },
      {
        heading: lang === "en" ? "Lesson map" : "خريطة الدروس",
        numbered: lessons.map(function (lesson) { return lesson.title; })
      }
    ];
    var sources = picked.map(function (lesson) {
      return {
        lesson_title: lesson.title,
        document_title: lesson.source,
        heading: lang === "en" ? "Lesson summary" : "خلاصة الدرس"
      };
    });
    var plain = blocks.map(function (block) {
      var lines = [block.heading + ":"];
      (block.bullets || []).forEach(function (b) { lines.push("- " + b.label + ": " + b.text); });
      (block.numbered || []).forEach(function (n, j) { lines.push((j + 1) + ". " + n); });
      return lines.join("\n");
    }).join("\n\n");
    var L = STRINGS[lang] || STRINGS.ar;
    return {
      answer: plain,
      blocks: blocks,
      sources: sources,
      suggestions: L.suggestions.slice(0, 3),
      intent: "course-summary",
      followup: null,
      lang: lang,
      context: {
        question: question,
        lang: lang,
        intent: "course-summary",
        concepts: [],
        lessonIds: picked.map(function (l) { return l.id; }),
        chunkKeys: [],
        sources: sources
      }
    };
  }

  function composeAnswer(data, question, context, options) {
    options = options || {};
    var lang = options.lang || detectLanguage(question, context && context.lang || options.uiLang);
    var L = STRINGS[lang] || STRINGS.ar;
    var courseSummary = detectCourseSummary(question);
    if (courseSummary && data && (data.lessons || []).length) {
      return courseSummaryAnswer(data, question, lang, courseSummary.count);
    }
    var followup = detectFollowup(question);
    var baseQuestion = question;
    var usedKeys = {}, contextLessonIds = null;

    if (followup && context && context.question) {
      baseQuestion = context.question;
      (context.chunkKeys || []).forEach(function (k) { usedKeys[k] = 1; });
      contextLessonIds = {};
      (context.lessonIds || []).forEach(function (id) { contextLessonIds[id] = 1; });
    } else if (followup && !context) {
      return {
        answer: L.needFirstText,
        blocks: [{ heading: L.needFirst, paragraphs: [L.needFirstText] }],
        sources: [],
        suggestions: L.starterSuggestions,
        lang: lang,
        context: null
      };
    }

    var intent = followup === "compare" ? "compare" : detectIntent(baseQuestion);
    if (followup === "summary") intent = "explain";
    if (followup === "mistakes") intent = "whatif";

    var concepts = detectConcepts(baseQuestion);
    var weights = queryWeights(baseQuestion, concepts);
    var originalTokens = contentTokens(baseQuestion);
    var ctx = {
      intent: intent,
      followup: followup,
      lang: lang,
      concepts: concepts,
      weights: weights,
      usedKeys: usedKeys,
      contextLessonIds: contextLessonIds
    };

    var chunks = buildChunks(data, lang).map(function (chunk) { return scoreChunk(chunk, ctx); });
    var selected = selectChunks(chunks, ctx);

    var topMatched = selected.length ? Math.max.apply(null, selected.map(function (c) { return c._matched; })) : 0;
    var coverage = originalTokens.length ? topMatched / originalTokens.length : 0;
    if (!selected.length || (!concepts.length && coverage < 0.34)) return null;

    var used = [];
    function mark(chunk) { if (used.indexOf(chunk) === -1) used.push(chunk); }

    var directCandidates = selected.slice();
    chunks.forEach(function (chunk) {
      if (chunk.type === "summary" && selected.some(function (s) { return s.lesson.id === chunk.lesson.id; }) &&
          directCandidates.indexOf(chunk) === -1) directCandidates.push(chunk);
    });
    var directChunk = directCandidates.sort(function (a, b) {
      function directScore(c) {
        var typeScore = { summary: 10, term: 7, key: 6, section: 5, quick: 0, table: -8, "table-row": -8, objective: -4 }[c.type] || 0;
        if (intent === "steps" && c.type === "summary") typeScore += 8;
        if (intent === "steps" && c.type === "term") typeScore -= 8;
        if (intent === "function" && c.type === "table-row") typeScore += 16;
        if (c.type === "quick" && followup !== "example") typeScore -= 14;
        if (intent === "define" && c.type === "term") typeScore += 5;
        if (intent !== "define" && c.type === "term") typeScore -= 9;
        if (followup === "example" && c.type === "quick") typeScore += 10;
        return c._score + typeScore + c._conceptHits * 3;
      }
      return directScore(b) - directScore(a);
    })[0] || selected[0];
    mark(directChunk);
    var direct = directChunk.type === "quick" ? directChunk.answer :
      bestSentences(directChunk, ctx, intent === "define" ? 2 : 1).join(" ");
    if (directChunk.type === "term") direct = direct.replace(/^[^:：]+[:：]\s*/, "");
    var directHeading = L.direct[intent] || L.direct.explain;
    if (followup === "more") directHeading = L.more;
    if (followup === "example") directHeading = L.example;
    if (followup === "summary") directHeading = L.summaryHeading;

    var blocks = [{ heading: directHeading, paragraphs: [direct] }];

    var explanation = [];
    selected.forEach(function (chunk) {
      if (chunk.type === "table") return;
      mark(chunk);
      if (chunk.type === "quick") {
        explanation.push({ label: chunk.question, text: chunk.answer });
        return;
      }
      bestSentences(chunk, ctx, chunk.type === "section" ? 2 : 1).forEach(function (sentence) {
        var text = sentence;
        if (chunk.type === "term" && normalize(text).indexOf(normalize(chunk.heading)) === 0) {
          text = text.replace(/^[^:：]+[:：]\s*/, "");
        }
        explanation.push({ label: chunk.heading, text: text });
      });
    });
    explanation = dedupeItems(explanation).filter(function (item) {
      return normalize(item.text) !== normalize(direct);
    }).slice(0, followup === "summary" ? 4 : 7);
    if (explanation.length) {
      blocks.push({
        heading: followup === "more" ? L.moreDetails : L.explanation,
        bullets: explanation
      });
    }

    var tableChunk = relevantTable(selected, ctx);
    if (tableChunk) {
      mark(tableChunk);
      blocks.push({
        heading: intent === "compare" ? L.compareTable : intent === "steps" ? L.steps : L.tableHeading,
        table: tableChunk.table
      });
    } else if (intent === "steps") {
      var stepItems = [];
      selected.forEach(function (chunk) {
        mark(chunk);
        bestSentences(chunk, ctx, 2).forEach(function (s) { stepItems.push(s); });
      });
      stepItems = dedupeItems(stepItems).slice(0, 6);
      if (stepItems.length > 1) blocks.push({ heading: L.steps, numbered: stepItems });
    }

    var asksTm = concepts.some(function (c) { return c.id === "tm"; }) ||
      /(حساب|احسب|معادله).*(tm|انصهار|بادئ)/i.test(normalize(baseQuestion));
    if (asksTm) {
      blocks.push({ heading: L.tm, bullets: tmCalculation(baseQuestion, lang) });
    }

    if (followup === "example") {
      var examples = [];
      chunks.filter(function (c) {
        return c.type === "quick" && selected.some(function (s) { return s.lesson.id === c.lesson.id; });
      }).sort(function (a, b) { return b._score - a._score; }).slice(0, 1).forEach(function (chunk) {
        mark(chunk);
        examples.push({ label: chunk.question, text: chunk.answer });
      });
      if (examples.length) blocks.push({ heading: L.application, bullets: examples });
    }

    var mistakeChunks = chunks.filter(function (chunk) {
      return chunk.type === "mistake" &&
        selected.some(function (s) { return s.lesson.id === chunk.lesson.id; }) &&
        (followup === "mistakes" || chunk._conceptHits > 0);
    }).sort(function (a, b) { return b._score - a._score; }).slice(0, followup === "mistakes" ? 4 : 1);
    if (mistakeChunks.length && followup !== "summary") {
      mistakeChunks.forEach(mark);
      blocks.push({
        heading: L.mistakes,
        bullets: dedupeItems(mistakeChunks.map(function (c) { return c.text; }))
      });
    }

    var sources = [], sourceSeen = {};
    used.forEach(function (chunk) {
      var key = chunk.lesson.id + "|" + chunk.heading;
      if (sourceSeen[key]) return;
      sourceSeen[key] = 1;
      sources.push({
        lesson_title: chunk.lesson.title,
        document_title: chunk.lesson.source,
        heading: chunk.heading
      });
    });

    var plain = blocks.map(function (block) {
      var lines = [block.heading + ":"];
      (block.paragraphs || []).forEach(function (p) { lines.push(p); });
      (block.bullets || []).forEach(function (b) {
        lines.push("- " + (typeof b === "string" ? b : (b.label ? b.label + ": " : "") + b.text));
      });
      (block.numbered || []).forEach(function (n, i) { lines.push((i + 1) + ". " + n); });
      if (block.table) {
        lines.push(block.table.headers.join(" | "));
        block.table.rows.forEach(function (r) { lines.push(r.join(" | ")); });
      }
      return lines.join("\n");
    }).join("\n\n");

    var suggestions = L.suggestions.slice();
    if (concepts.length > 1 || intent === "compare") suggestions.splice(1, 0, L.compareSuggestion);
    else suggestions.push(L.mistakesSuggestion);

    return {
      answer: plain,
      blocks: blocks,
      sources: sources,
      suggestions: suggestions.slice(0, 4),
      intent: intent,
      followup: followup,
      lang: lang,
      context: {
        question: baseQuestion,
        lang: lang,
        intent: intent,
        concepts: concepts.map(function (c) { return c.id; }),
        lessonIds: used.map(function (c) { return c.lesson.id; })
          .filter(function (id, i, arr) { return arr.indexOf(id) === i; }),
        chunkKeys: used.map(function (c) { return c.key; }),
        sources: sources
      }
    };
  }

  var engine = {
    normalize: normalize,
    detectIntent: detectIntent,
    detectFollowup: detectFollowup,
    detectLanguage: detectLanguage,
    detectConcepts: detectConcepts,
    detectCourseSummary: detectCourseSummary,
    localAnswer: composeAnswer
  };
  if (typeof module !== "undefined" && module.exports) module.exports = engine;
  if (typeof window !== "undefined") window.SciencawyAssistant = engine;
  if (typeof document === "undefined") return;

  var S = window.Sciencawy;
  var form = document.querySelector("#ask-form");
  if (!form) return;
  var courseSelect = document.querySelector("#ask-course");
  function applyCourseTheme(slug){document.body.classList.toggle("course-theme-entomology",slug==="entomology-2");document.body.classList.toggle("course-theme-molecular",slug!=="entomology-2");}
  var hint = document.querySelector("[data-course-hint]");
  var status = document.querySelector("#ask-status");
  var answerBox = document.querySelector("#answer-box");
  var answerText = document.querySelector("#answer-text");
  var answerSources = document.querySelector("#answer-sources");
  var followups = document.querySelector("#answer-followups");
  var questionInput = document.querySelector("#ask-question");
  var lastAnswer = "", lastQuestion = "", lastCourse = "molecular-biology";
  var conversationContext = null;
  var courseCache = {};
  function storedLang() {
    try {
      var value = localStorage.getItem("sciencawy_lang");
      return value === "en" || value === "ar" ? value : null;
    } catch (e) { return null; }
  }
  function uiText(lang) {
    return lang === "en" ? {
      hint: "The assistant gathers each answer from several course lessons and cites its sources. You can follow up with “Explain more” or “Give me an example”.",
      searching: "Gathering the answer from the course lessons…",
      sources: "Sources", followups: "Continue with a short question",
      noSource: "No sufficient source in the course for this answer.",
      refusalHeading: "Not clearly covered in the course",
      refusal: "I could not find a sufficient answer in the published course, so I will not invent one. Try asking with a term from the lesson, or review the lessons on the course page.",
      loadError: "We could not load the course content right now.",
      apiFallback: "The AI service is unavailable right now, so I answered from the published course lessons.",
      serviceUnavailable: "The AI service is unavailable right now, so I answered from the published course lessons.",
      dailyLimit: "You have reached today's question limit, so I answered from the published course lessons.",
      loginRequired: "Log in first to use the smart assistant, then ask your question again. Meanwhile, here is an answer from the published course lessons.",
      loginButton: "Log in",
      englishFallback: "The English edition of the course content is not available yet, so the explanation below is drawn from the Arabic edition.",
      voiceUnsupported: "Your browser does not support voice questions. Type your question instead.",
      listening: "Listening… speak now.",
      heard: "I heard you. Review the question and press “Ask the assistant”.",
      voiceError: "We could not hear you right now. Try typing the question.",
      listenUnsupported: "Your browser does not support listening to the explanation.",
      reportSent: "Your report was received. Thank you.",
      reportFailed: "We could not send the report right now."
    } : {
      hint: "المساعد بيجمع الإجابة من أكثر من درس في المقرر اللي تختاره وبيذكر مصادره. تقدر تكمل بسؤال قصير زي «اشرح أكتر» أو «اديني مثال».",
      searching: "بنجمع الإجابة من دروس المقرر…",
      sources: "المصادر", followups: "كمّل بسؤال قصير",
      noSource: "مفيش مصدر كافٍ في المقرر للإجابة دي.",
      refusalHeading: "مش موجودة بوضوح في المقرر",
      refusal: "مش لاقي إجابة كافية في محتوى المقرر المنشور هنا، فمش هخترع إجابة. جرّب تسأل بمصطلح من الدرس، أو راجع الدروس في صفحة المقرر.",
      loadError: "مش قادرين نحمّل محتوى المقرر دلوقتي.",
      apiFallback: "خدمة الذكاء الاصطناعي مش متاحة دلوقتي، فجاوبتك من دروس الموقع المنشورة.",
      serviceUnavailable: "خدمة الذكاء الاصطناعي مش متاحة دلوقتي، فجاوبتك من دروس الموقع المنشورة.",
      dailyLimit: "وصلت لحد أسئلة اليوم، فجاوبتك من دروس الموقع المنشورة.",
      loginRequired: "سجّل دخولك الأول علشان تستخدم المساعد الذكي، وبعدين ارجع اسأل سؤالك. ودي إجابة من دروس الموقع المنشورة لحد ما تسجل.",
      loginButton: "تسجيل الدخول",
      englishFallback: "",
      voiceUnsupported: "متصفحك مش بيدعم السؤال بالصوت. اكتب سؤالك بدل كده.",
      listening: "اسمعك… اتكلم دلوقتي.",
      heard: "سمعتك. راجع السؤال واضغط «اسأل المساعد».",
      voiceError: "مش قادرين نسمعك دلوقتي. جرّب تكتب السؤال.",
      listenUnsupported: "متصفحك مش بيدعم سماع الشرح صوتيًا.",
      reportSent: "وصلنا بلاغك، شكرًا.",
      reportFailed: "مش قادرين نبعت البلاغ دلوقتي."
    };
  }
  function loadCourse(lang) {
    var slug = courseSelect && courseSelect.value ? courseSelect.value : lastCourse;
    var key = slug + ":" + lang;
    if (courseCache[key]) return Promise.resolve(courseCache[key]);
    return S.loadLocalCourse(slug).then(function (data) {
      courseCache[key] = { data: data, contentLang: lang };
      return courseCache[key];
    });
  }

  if (!S.apiReady && hint) hint.textContent = uiText(storedLang() || "ar").hint;
  S.loadCourseRegistry().then(function (courses) {
    var lang = storedLang() || "ar";
    courseSelect.innerHTML = courses.map(function (c) {
      return '<option value="' + S.escapeHtml(c.slug) + '">' +
        S.escapeHtml(lang === "en" && c.title_en ? c.title_en : c.title) + "</option>";
    }).join("");
    var wanted = new URLSearchParams(location.search).get("slug");
    if (wanted && courses.some(function (c) { return c.slug === wanted; })) courseSelect.value = wanted;
    applyCourseTheme(courseSelect.value);
    courseSelect.addEventListener("change", function () { applyCourseTheme(courseSelect.value); });
  }).catch(function () {});
  if (S.supabaseReady) {
    S.supabaseSelect("courses", "select=slug,title&status=eq.published&order=created_at.asc")
      .then(function (rows) {
        rows.filter(function (c) {
          return !Array.prototype.some.call(courseSelect.options, function (o) { return o.value === c.slug; });
        }).forEach(function (c) {
          var opt = document.createElement("option");
          opt.value = c.slug; opt.textContent = c.title; courseSelect.appendChild(opt);
        });
      }).catch(function () {});
  }

  function renderBlocks(blocks) {
    return blocks.map(function (block) {
      var html = "<section class=\"answer-block\"><h3>" + S.escapeHtml(block.heading) + "</h3>";
      (block.paragraphs || []).forEach(function (p) { html += "<p>" + S.escapeHtml(p) + "</p>"; });
      if (block.bullets && block.bullets.length) {
        html += "<ul>" + block.bullets.map(function (b) {
          if (typeof b === "string") return "<li>" + S.escapeHtml(b) + "</li>";
          return "<li>" + (b.label ? "<strong>" + S.escapeHtml(b.label) + ":</strong> " : "") +
            S.escapeHtml(b.text) + "</li>";
        }).join("") + "</ul>";
      }
      if (block.numbered && block.numbered.length) {
        html += "<ol>" + block.numbered.map(function (n) {
          return "<li>" + S.escapeHtml(typeof n === "string" ? n : n.text) + "</li>";
        }).join("") + "</ol>";
      }
      if (block.table) {
        html += "<div class=\"table-wrap\"><table class=\"lesson-table\"><thead><tr>" +
          block.table.headers.map(function (h) { return "<th>" + S.escapeHtml(h) + "</th>"; }).join("") +
          "</tr></thead><tbody>" +
          block.table.rows.map(function (row) {
            return "<tr>" + row.map(function (cell) { return "<td>" + S.escapeHtml(cell) + "</td>"; }).join("") + "</tr>";
          }).join("") + "</tbody></table></div>";
      }
      return html + "</section>";
    }).join("");
  }

  function renderPlainAnswer(text) {
    var blocks = [], current = null;
    String(text || "").split(/\n+/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      if (/[:：]$/.test(line) && line.length < 70) {
        current = { heading: line.replace(/[:：]$/, ""), paragraphs: [], bullets: [] };
        blocks.push(current);
      } else if (/^[-•]\s*/.test(line)) {
        if (!current) { current = { heading: "الإجابة", paragraphs: [], bullets: [] }; blocks.push(current); }
        current.bullets.push(line.replace(/^[-•]\s*/, ""));
      } else {
        if (!current) { current = { heading: "الإجابة", paragraphs: [], bullets: [] }; blocks.push(current); }
        current.paragraphs.push(line);
      }
    });
    return renderBlocks(blocks.length ? blocks : [{ heading: "الإجابة", paragraphs: [String(text || "")] }]);
  }

  function showAnswer(data, note, lang) {
    lang = lang || data.lang || storedLang() || "ar";
    var T = uiText(lang);
    answerBox.setAttribute("lang", lang);
    answerBox.setAttribute("dir", lang === "en" ? "ltr" : "rtl");
    var sourcesHeading = document.querySelector("#sources-heading");
    if (sourcesHeading) sourcesHeading.textContent = T.sources;
    lastAnswer = data.answer || "";
    answerText.innerHTML = data.blocks ? renderBlocks(data.blocks) : renderPlainAnswer(lastAnswer);
    var sources = Array.isArray(data.sources) ? data.sources : [];
    answerSources.innerHTML = sources.length ? sources.map(function (s) {
      var label = [s.lesson_title, s.heading, s.page_number ? "صفحة " + s.page_number : "", s.document_title]
        .filter(Boolean).join(" — ");
      return "<li>" + S.escapeHtml(label || T.noSource) + "</li>";
    }).join("") : "<li>" + S.escapeHtml(T.noSource) + "</li>";

    if (followups) {
      var suggestions = data.suggestions || STRINGS[lang].suggestions;
      followups.innerHTML = "<h3>" + S.escapeHtml(T.followups) + "</h3><div class=\"followup-list\">" +
        suggestions.map(function (s) {
          return "<button class=\"followup-chip\" type=\"button\" data-followup=\"" +
            S.escapeHtml(s) + "\">" + S.escapeHtml(s) + "</button>";
        }).join("") + "</div>";
      followups.querySelectorAll("[data-followup]").forEach(function (button) {
        button.addEventListener("click", function () {
          questionInput.value = button.getAttribute("data-followup");
          if (form.requestSubmit) form.requestSubmit();
          else form.dispatchEvent(new Event("submit", { cancelable: true }));
        });
      });
    }
    answerBox.hidden = false;
    status.textContent = note || "";
    answerBox.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // رسالة الدخول مع زر لصفحة الدخول، بتظهر بدل رسالة «الخدمة مش متاحة» المضللة.
  function showLoginPrompt(lang) {
    var T = uiText(lang);
    status.textContent = "";
    var box = document.createElement("span");
    box.className = "login-prompt";
    var text = document.createElement("span");
    text.textContent = T.loginRequired;
    var link = document.createElement("a");
    link.className = "btn btn-primary";
    link.href = "login.html";
    link.textContent = T.loginButton;
    box.appendChild(text);
    box.appendChild(link);
    status.appendChild(box);
  }

  function localFallback(question, reason, lang) {
    // reason ممكن تكون نص ملاحظة، أو { login: true } لعرض زر تسجيل الدخول.
    var loginPrompt = Boolean(reason && typeof reason === "object" && reason.login);
    if (loginPrompt) reason = "";
    lang = lang || detectLanguage(question, conversationContext && conversationContext.lang || storedLang());
    var T = uiText(lang);
    return loadCourse(lang).then(function (loaded) {
      var result = composeAnswer(loaded.data, question, conversationContext, {
        lang: lang,
        uiLang: storedLang()
      });
      var note = [reason || "", loaded.contentLang !== lang ? T.englishFallback : ""]
        .filter(Boolean).join(" ");
      if (!result) {
        showAnswer({
          answer: T.refusal,
          blocks: [{ heading: T.refusalHeading, paragraphs: [T.refusal] }],
          sources: [],
          suggestions: STRINGS[lang].starterSuggestions,
          lang: lang
        }, note, lang);
        if (loginPrompt) showLoginPrompt(lang);
        return;
      }
      conversationContext = result.context || conversationContext;
      showAnswer(result, note, lang);
      if (loginPrompt) showLoginPrompt(lang);
    }).catch(function () {
      status.textContent = T.loadError;
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var question = questionInput.value.trim();
    if (!question) return;
    lastCourse = courseSelect.value || "molecular-biology";
    lastQuestion = question;
    var lang = detectLanguage(question, conversationContext && conversationContext.lang || storedLang());
    var T = uiText(lang);
    status.textContent = T.searching;
    answerBox.hidden = true;

    if (S.apiReady) {
      var followup = detectFollowup(question);
      var apiQuestion = (lang === "en"
        ? "Answer in English, using only the course passages.\n"
        : "أجب بالعربية البسيطة، من مقاطع المقرر فقط.\n") + question;
      if (followup && conversationContext && conversationContext.question) {
        apiQuestion = "سؤال الطالب السابق: " + conversationContext.question +
          "\nالإجابة السابقة باختصار: " + String(lastAnswer || "").slice(0, 900) +
          "\nسؤال المتابعة: " + question;
      }
      // حدّث الجلسة الأول؛ من غير جلسة صالحة ما نبعتش للخادم أصلًا
      // ونعرض زر تسجيل الدخول مع إجابة محلية من الدروس.
      var ensureSession = S.refreshSession
        ? S.refreshSession().catch(function () { return S.session(); })
        : Promise.resolve(S.session());
      ensureSession.then(function (session) {
        if (!session || !session.access_token) {
          localFallback(question, { login: true }, lang);
          return null;
        }
        var headers = {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token
        };
        return fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/ask", {
          method: "POST", headers: headers,
          body: JSON.stringify({ course_slug: lastCourse, question: apiQuestion, language: lang })
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (data) {
            if (!r.ok) {
              var err = new Error(data.detail || "حصلت مشكلة في خدمة المساعد.");
              err.status = r.status;
              throw err;
            }
            return data;
          });
        });
      }).then(function (data) {
        if (!data) return;
        if (!followup) {
          conversationContext = {
            question: question,
            lang: lang,
            lessonIds: [],
            chunkKeys: [],
            sources: data.sources || []
          };
        }
        data.suggestions = data.suggestions || STRINGS[lang].suggestions.concat(STRINGS[lang].compareSuggestion);
        data.lang = lang;
        showAnswer(data, "", lang);
      }).catch(function (error) {
        // كل حالة برسالتها الحقيقية: 401 دخول، 429 حد اليوم، غير كده خدمة/شبكة.
        if (error && error.status === 401) {
          S.saveSession(null);
          localFallback(question, { login: true }, lang);
        } else if (error && error.status === 429) {
          localFallback(question, T.dailyLimit, lang);
        } else {
          localFallback(question, T.serviceUnavailable, lang);
        }
      });
      return;
    }
    localFallback(question, "", lang);
  });

  var voiceBtn = document.querySelector("#voice-question");
  voiceBtn.addEventListener("click", function () {
    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { status.textContent = uiText(storedLang() || "ar").voiceUnsupported; return; }
    var recognition = new Recognition();
    recognition.lang = (storedLang() || (conversationContext && conversationContext.lang) || "ar") === "en" ? "en-US" : "ar-EG"; recognition.interimResults = false;
    status.textContent = uiText(storedLang() || "ar").listening;
    recognition.onresult = function (event) {
      questionInput.value = event.results[0][0].transcript;
      status.textContent = uiText(storedLang() || "ar").heard;
    };
    recognition.onerror = function () { status.textContent = uiText(storedLang() || "ar").voiceError; };
    recognition.start();
  });
  document.querySelector("#listen-answer").addEventListener("click", function () {
    if (lastAnswer && !S.speak(lastAnswer)) status.textContent = uiText(storedLang() || "ar").listenUnsupported;
  });
  var pauseBtn = document.querySelector("#pause-listening");
  if (pauseBtn) pauseBtn.addEventListener("click", function () { S.pauseSpeech(); });
  var resumeBtn = document.querySelector("#resume-listening");
  if (resumeBtn) resumeBtn.addEventListener("click", function () { S.resumeSpeech(); });
  document.querySelector("#stop-listening").addEventListener("click", function () {
    S.stopSpeech();
  });
  document.querySelector("#report-error").addEventListener("click", function () {
    var reportStatus = document.querySelector("#report-status");
    var summary = "بلاغ عن خطأ في مساعد ساينساوي\nالمقرر: " + lastCourse + "\nالسؤال: " + lastQuestion + "\nالإجابة: " + lastAnswer;
    if (S.apiReady) {
      fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/error-reports", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course_slug: lastCourse, question: lastQuestion, answer: lastAnswer })
      }).then(function (r) {
        reportStatus.textContent = r.ok ? uiText(storedLang() || "ar").reportSent : uiText(storedLang() || "ar").reportFailed;
      }).catch(function () { S.copyText(summary, reportStatus); });
    } else S.copyText(summary, reportStatus);
  });
})();
