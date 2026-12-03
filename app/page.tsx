"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Download, FileDown, Heart, Image as ImageIcon, RotateCcw, Sparkles, X } from "lucide-react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const QUESTIONS = [
  { key:"highlights", label:"The highlight reel", prompt:"What was the best bit?", placeholder:"A win, a laugh, a random Tuesday that turned legendary..." },
  { key:"relationships", label:"The cast", prompt:"Who made a cameo?", placeholder:"A person you met, missed, got closer to, or will remember..." },
  { key:"challenges", label:"The plot twist", prompt:"What caught you off guard?", placeholder:"A surprise, a mess, a lesson, or something you absolutely did not see coming..." },
];
type MonthData = { [key:string]: string; rating:string };
type Answers = Record<string, MonthData>;
type Theme = "noir" | "solace" | "cosmos" | "bloom" | "evergreen" | "mono";
type Slide = { kicker:string; title:string; body:string; index:string; kind:string };
const EMPTY = ():MonthData => ({ relationships:"",intentions:"",achievements:"",experiences:"",highlights:"",challenges:"",lessons:"",growth:"",rating:"" });
const THEMES:Record<Theme,{name:string;bg:string;fg:string;accent:string;muted:string;swatch:string}> = {
  noir:{name:"Noir",bg:"#211b2a",fg:"#f6f0e8",accent:"#d0b2e8",muted:"#c6b8cf",swatch:"linear-gradient(135deg,#211b2a,#5a426d)"},
  solace:{name:"Solace",bg:"#f1e8dc",fg:"#382d27",accent:"#a36e52",muted:"#76665b",swatch:"linear-gradient(135deg,#f1e8dc,#cbb6a2)"},
  cosmos:{name:"Cosmos",bg:"#20294f",fg:"#f1f1ff",accent:"#aab9ff",muted:"#c3c9e8",swatch:"linear-gradient(135deg,#20294f,#5869a8)"},
  bloom:{name:"Bloom",bg:"#f4e3e9",fg:"#512c40",accent:"#b65e80",muted:"#805c6c",swatch:"linear-gradient(135deg,#f4e3e9,#d48ba5)"},
  evergreen:{name:"Evergreen",bg:"#e4ede3",fg:"#263d2c",accent:"#588061",muted:"#617565",swatch:"linear-gradient(135deg,#e4ede3,#8eae91)"},
  mono:{name:"Mono",bg:"#171717",fg:"#f5f5f5",accent:"#cfcfcf",muted:"#b0b0b0",swatch:"linear-gradient(135deg,#171717,#666666)"},
};
const STORAGE_KEY = "yearbook-lite-v1";
const emptyAnswers = ():Answers => Object.fromEntries(MONTHS.map(m=>[m,EMPTY()]));
const trim = (s:string) => s.trim();
const sentence = (s:string, fallback:string) => trim(s) || fallback;
const allText = (data:Answers,key:string) => MONTHS.map(m=>trim(data[m]?.[key]||"")).filter(Boolean);
const countFilledMonths = (data:Answers) => MONTHS.filter(m=>QUESTIONS.some(q=>trim(data[m]?.[q.key]||""))||trim(data[m]?.rating||"")).length;

export default function Home() {
  const [screen,setScreen] = useState<"home"|"journal"|"themes"|"story">("home");
  const [year,setYear] = useState(String(new Date().getFullYear()));
  const [answers,setAnswers] = useState<Answers>(emptyAnswers);
  const [monthIndex,setMonthIndex] = useState(0);
  const [theme,setTheme] = useState<Theme>("bloom");
  const [slideIndex,setSlideIndex] = useState(0);
  const [annual,setAnnual] = useState({reflection:"",proud:"",surprise:"",next:"",rating:""});
  const [hydrated,setHydrated] = useState(false);
  const [saved,setSaved] = useState(false);
  const [exporting,setExporting] = useState(false);
  const [aiConsent,setAiConsent] = useState(false);
  const [analyticsConsent,setAnalyticsConsent] = useState(false);
  const [analyticsSaving,setAnalyticsSaving] = useState(false);
  const [analyticsError,setAnalyticsError] = useState("");
  const [analyticsSavedSource,setAnalyticsSavedSource] = useState("");
  const [aiLoading,setAiLoading] = useState(false);
  const [aiError,setAiError] = useState("");
  const [aiStory,setAiStory] = useState<{title:string;subtitle:string;slides:Slide[]}|null>(null);
  const [aiStorySource,setAiStorySource] = useState("");
  const slideRef = useRef<HTMLDivElement>(null);
  const month = MONTHS[monthIndex];
  const storyInput = useMemo(()=>JSON.stringify({year,answers,annual}),[year,answers,annual]);

  useEffect(()=>{
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if(raw){const parsed=JSON.parse(raw);if(parsed.answers)setAnswers({...emptyAnswers(),...parsed.answers});if(parsed.year)setYear(String(parsed.year));if(parsed.theme)setTheme(parsed.theme);if(parsed.annual)setAnnual({...annual,...parsed.annual});if(parsed.aiStory)setAiStory(parsed.aiStory);if(parsed.aiStorySource)setAiStorySource(parsed.aiStorySource);}
    } catch {}
    setHydrated(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  useEffect(()=>{
    if(!hydrated)return;
    setSaved(false);
    const id=window.setTimeout(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify({year,answers,theme,annual,aiStory,aiStorySource}));setSaved(true);}catch{}},350);
    return ()=>window.clearTimeout(id);
  },[answers,year,theme,annual,aiStory,aiStorySource,hydrated]);
  const updateField = (key:string,value:string) => setAnswers(prev=>({...prev,[month]:{...EMPTY(),...prev[month],[key]:value}}));
  const answeredMonths = countFilledMonths(answers);
  const completedFields = MONTHS.reduce((n,m)=>n+QUESTIONS.filter(q=>trim(answers[m]?.[q.key]||"")).length+(trim(answers[m]?.rating||"")?1:0),0);
  const totalFields = 12*4;
  const progress = Math.round(completedFields/totalFields*100);
  const ratings = MONTHS.map(m=>Number(answers[m]?.rating||0)).filter(n=>n>0);
  const average = ratings.length ? (ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1) : "—";
  const highest = MONTHS.filter(m=>Number(answers[m]?.rating||0)>0).sort((a,b)=>Number(answers[b].rating)-Number(answers[a].rating))[0];
  const lowest = MONTHS.filter(m=>Number(answers[m]?.rating||0)>0).sort((a,b)=>Number(answers[a].rating)-Number(answers[b].rating))[0];
  const goals = allText(answers,"intentions").length;
  const achievements = allText(answers,"achievements").length;
  const relationshipEntries = allText(answers,"relationships").length;
  const experiences = allText(answers,"experiences").length;
  const slides:Slide[] = useMemo(()=>{
    const result:Slide[]=[];
    result.push({kicker:"YOUR YEARBOOK · "+year,title:"Every year leaves a story.",body:sentence(annual.reflection,"Twelve months. Countless moments. One story that belongs entirely to you."),index:"01",kind:"opening"});
    result.push({kicker:"THE YEAR AT A GLANCE",title:year+" in a few numbers.",body:MONTHS.filter(m=>countFilledMonths({[m]:answers[m]} as Answers)).length+" months documented\n"+completedFields+" reflections captured\n"+(ratings.length?average+" / 10 average month rating":"Your story, still unfolding"),index:"02",kind:"stats"});
    const rel=allText(answers,"relationships");if(rel.length)result.push({kicker:"THE PEOPLE",title:"No year happens alone.",body:rel.slice(0,4).join("\n\n"),index:String(result.length+1).padStart(2,"0"),kind:"relationships"});
    const intent=allText(answers,"intentions");if(intent.length)result.push({kicker:"THE AMBITION",title:"You had things in mind.",body:intent.slice(0,5).join("\n\n"),index:String(result.length+1).padStart(2,"0"),kind:"intentions"});
    const wins=allText(answers,"achievements");if(wins.length)result.push({kicker:"THE WINS",title:"Give yourself some credit.",body:wins.slice(0,5).join("\n\n"),index:String(result.length+1).padStart(2,"0"),kind:"achievements"});
    const moments=allText(answers,"highlights");if(moments.length)result.push({kicker:"THE MOMENTS",title:"The moments worth keeping.",body:moments.slice(0,5).join("\n\n"),index:String(result.length+1).padStart(2,"0"),kind:"highlights"});
    const hard=allText(answers,"challenges");if(hard.length)result.push({kicker:"THE HARD PART",title:"You made it through.",body:hard.slice(0,4).join("\n\n"),index:String(result.length+1).padStart(2,"0"),kind:"challenges"});
    const lessons=allText(answers,"lessons");if(lessons.length)result.push({kicker:"WHAT STAYED WITH YOU",title:"Lessons from the living.",body:lessons.slice(0,5).join("\n\n"),index:String(result.length+1).padStart(2,"0"),kind:"lessons"});
    const growth=allText(answers,"growth");if(growth.length)result.push({kicker:"THE EVOLUTION",title:"Not who you were in January.",body:growth.slice(0,5).join("\n\n"),index:String(result.length+1).padStart(2,"0"),kind:"growth"});
    result.push({kicker:"THE VERDICT",title:ratings.length?average+" / 10":"A year still becoming.",body:(highest?"Your brightest month: "+highest+".\n":"")+ (lowest?"Your toughest month: "+lowest+".\n":"")+sentence(annual.proud,"You showed up for your own story.")+"\n\n"+sentence(annual.surprise,"Some chapters were not in the plan."),index:String(result.length+1).padStart(2,"0"),kind:"verdict"});
    result.push({kicker:"THE NEXT CHAPTER",title:"Dear future me…",body:sentence(annual.next,"Keep going. There is more story to write."),index:String(result.length+1).padStart(2,"0"),kind:"closing"});
    return result;
  },[answers,annual,year,completedFields,ratings.length,average,highest,lowest]);
  const STORY_VERSION = "::narrative-v2";
  const hasCurrentAiStory = Boolean(aiStory && aiStorySource === storyInput + STORY_VERSION);
  const activeSlides = hasCurrentAiStory && aiStory ? aiStory.slides : slides;
  const goToStory = ()=>{setSlideIndex(0);setAiError("");setScreen("story");};
  const generateAiStory = async()=>{
    if(!aiConsent || aiLoading)return;
    if(hasCurrentAiStory){goToStory();return;}
    setAiLoading(true);
    setAiError("");
    try{
      const response=await fetch("/api/yearbook",{method:"POST",headers:{"Content-Type":"application/json"},body:storyInput});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"The story generator couldn't finish.");
      if(!result.story||!Array.isArray(result.story.slides))throw new Error("The story generator returned an incomplete result.");
      setAiStory(result.story);
      setAiStorySource(storyInput + STORY_VERSION);
      setSlideIndex(0);
      setScreen("story");
    }catch(error){
      setAiError(error instanceof Error?error.message:"Something went wrong. Your answers are still safe.");
    }finally{
      setAiLoading(false);
    }
  };
  const saveResearchSubmission = async () => {
    if (!analyticsConsent || analyticsSaving || analyticsSavedSource === storyInput) return;
    setAnalyticsSaving(true);
    setAnalyticsError("");
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: true, year, answers, annual, theme }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your answers could not be saved.");
      setAnalyticsSavedSource(storyInput);
    } catch (error) {
      setAnalyticsError(error instanceof Error ? error.message : "Your answers could not be saved. Your Yearbook is still safe on this device.");
    } finally {
      setAnalyticsSaving(false);
    }
  };
  const exportSlide = useCallback(async()=>{
    if(!slideRef.current)return;
    setExporting(true);
    try{
      const data=await toPng(slideRef.current,{pixelRatio:3,cacheBust:true});
      const a=document.createElement("a");a.download="yearbook-"+year+"-slide-"+(slideIndex+1)+".png";a.href=data;a.click();
    }catch(e){console.error(e);alert("Couldn't export this slide. Try again.");}
    finally{setExporting(false);}
  },[year,slideIndex]);
  const exportPdf = useCallback(async()=>{
    setExporting(true);
    try{
      const pdf=new jsPDF({orientation:"portrait",unit:"mm",format:[101.25,180]});
      for(let i=0;i<activeSlides.length;i++){
        setSlideIndex(i);
        await new Promise(r=>setTimeout(r,120));
        const node=document.querySelector("[data-export-slide]") as HTMLElement|null;
        if(!node)continue;
        const data=await toPng(node,{pixelRatio:2,cacheBust:true});
        if(i>0)pdf.addPage([101.25,180],"portrait");
        pdf.addImage(data,"PNG",0,0,101.25,180);
      }
      pdf.save("yearbook-"+year+".pdf");
    }catch(e){console.error(e);alert("PDF export failed. Please try again.");}
    finally{setExporting(false);}
  },[activeSlides,year]);
  const themeStyle=THEMES[theme];
  const reset=()=>{if(confirm("Clear this Yearbook from this browser? This cannot be undone.")){localStorage.removeItem(STORAGE_KEY);setAnswers(emptyAnswers());setAnnual({reflection:"",proud:"",surprise:"",next:"",rating:""});setAiStory(null);setAiStorySource("");setYear(String(new Date().getFullYear()));setTheme("bloom");setScreen("home");}};
  const downloadBackup=()=>{const blob=new Blob([JSON.stringify({year,answers,annual,theme},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="yearbook-"+year+"-backup.json";a.click();URL.revokeObjectURL(url);};

  return <main className="site-shell">
    <header className="topbar">
      <button className="brand" style={{border:0,background:"transparent",color:"inherit",padding:0}} onClick={()=>setScreen("home")}><span className="brand-mark">Y</span> YEARBOOK</button>
      <div className="top-note">EVERY YEAR LEAVES A STORY</div>
      {screen!=="home"&&<button className="icon-button" aria-label="Return home" onClick={()=>setScreen("home")}><X size={16}/></button>}
    </header>

    {screen==="home"&&<><section className="hero">
      <div><div className="eyebrow">A PERSONAL YEAR IN REVIEW</div><h1>Every year<br/>leaves <em>a story.</em></h1><p className="hero-copy">The people, plans, plot twists and little moments that made your year yours. Gather them here, then turn them into something worth keeping.</p>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="button" onClick={()=>setScreen("journal")}>Create my Yearbook <ArrowUpRight size={16}/></button><button className="button secondary" onClick={()=>setScreen("themes")}>Explore themes</button></div>
        <div className="hero-foot">NO ACCOUNT · OPTIONAL AI · LOCAL BY DEFAULT</div>
      </div>
      <div className="hero-art" aria-label="Yearbook story cover preview"><div className="poster-shadow"/><div className="poster"><div className="poster-kicker">A YEAR WORTH REMEMBERING</div><div className="poster-title">The year<br/>I became <span>more.</span></div><div className="poster-orbit"/><div className="poster-bottom"><span>YOUR YEARBOOK</span><span>VOL. {year}</span></div></div></div>
    </section>
    <section className="section"><div className="section-inner"><div className="eyebrow">THOUGHTFULLY SIMPLE</div><h2 className="section-heading">A year is too much to<br/>leave to memory.</h2><p className="section-sub">No sign-up, no complicated setup. Just a few thoughtful prompts and a visual story that feels like yours.</p><div className="steps">
      <div className="step"><div className="step-number">01</div><div><h3>Look back</h3><p>Move through the months and capture the people, plans, wins and lessons.</p></div></div>
      <div className="step"><div className="step-number">02</div><div><h3>Make it yours</h3><p>Choose a visual world that matches the way your year felt.</p></div></div>
      <div className="step"><div className="step-number">03</div><div><h3>Take it with you</h3><p>Download your story as individual images or one keepsake PDF.</p></div></div>
    </div></div></section>
    <section className="maker-section">
      <div className="maker-inner">
        <div className="maker-intro"><div className="eyebrow">A LITTLE BEYOND THE YEARBOOK</div><h2>Made by an independent creator.</h2><p>If you enjoyed this, here are a few other things I&apos;ve been building. No hard sell. Just a few doors worth opening.</p></div>
        <div className="maker-showcase">
          <a className="maker-preview" href="https://ileotaku.com" target="_blank" rel="noreferrer">
            <div className="maker-preview-screen"><iframe src="https://ileotaku.com" title="IleOtaku live website preview" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="strict-origin-when-cross-origin" /></div>
            <div className="maker-preview-meta"><span><span className="maker-type">ANIME COMMUNITY</span><strong>IleOtaku</strong><small>A space for anime fans.</small></span><ArrowUpRight size={17}/></div>
          </a>
          <a className="maker-preview" href="https://eternalnexus.app" target="_blank" rel="noreferrer">
            <div className="maker-preview-screen"><iframe src="https://eternalnexus.app" title="Eternal Nexus live website preview" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="strict-origin-when-cross-origin" /></div>
            <div className="maker-preview-meta"><span><span className="maker-type">GAMING & COMMUNITY</span><strong>Eternal Nexus</strong><small>Play. Compete. Connect.</small></span><ArrowUpRight size={17}/></div>
          </a>
          <a className="maker-preview" href="https://mindmetrics-sand.vercel.app" target="_blank" rel="noreferrer">
            <div className="maker-preview-screen"><iframe src="https://mindmetrics-sand.vercel.app" title="MindMetrics live website preview" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="strict-origin-when-cross-origin" /></div>
            <div className="maker-preview-meta"><span><span className="maker-type">THINKING & INSIGHT</span><strong>MindMetrics</strong><small>Explore the way you think.</small></span><ArrowUpRight size={17}/></div>
          </a>
          <a className="maker-preview" href="https://kin-attraction.vercel.app" target="_blank" rel="noreferrer">
            <div className="maker-preview-screen"><iframe src="https://kin-attraction.vercel.app" title="Kin Attraction live website preview" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="strict-origin-when-cross-origin" /></div>
            <div className="maker-preview-meta"><span><span className="maker-type">DIGITAL EXPERIENCE</span><strong>Kin Attraction</strong><small>A closer look at the project.</small></span><ArrowUpRight size={17}/></div>
          </a>
          <a className="maker-preview maker-preview-hire" href="https://zamyilton.vercel.app" target="_blank" rel="noreferrer">
            <div className="maker-preview-screen"><iframe src="https://zamyilton.vercel.app" title="Zamyilton portfolio live website preview" loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="strict-origin-when-cross-origin" /></div>
            <div className="maker-preview-meta"><span><span className="maker-type">WORK WITH THE CREATOR</span><strong>Need a website or digital experience?</strong><small>Explore my work and get in touch about a project.</small></span><ArrowUpRight size={17}/></div>
          </a>
        </div>
      </div>
    </section>
    <footer className="footer"><span>© YEARBOOK {new Date().getFullYear()}</span><span>MADE FOR THE YEARS THAT MAKE US.</span></footer></>}

    {screen==="journal"&&<div className="app-wrap">
      <div className="app-head"><div><div className="eyebrow">YOUR PERSONAL ARCHIVE</div><h1>Let&apos;s revisit {year}.</h1><p className="muted small">Three tiny prompts. Skip anything. This is a highlight reel, not a tax return.</p></div><div style={{minWidth:130}}><label className="small muted" htmlFor="year">YEAR</label><input id="year" type="number" min="1900" max="2100" value={year} onChange={e=>setYear(e.target.value)} style={{display:"block",width:110,padding:"9px 10px",marginTop:6,border:"1px solid var(--line)",background:"var(--surface)"}}/></div></div>
      <div style={{display:"flex",justifyContent:"space-between",font:"10px var(--mono)",color:"var(--muted)",marginBottom:9}}><span>{answeredMonths} OF 12 MONTHS STARTED</span><span>{progress}% DOCUMENTED</span></div><div className="progress-track"><div className="progress-fill" style={{width:progress+"%"}}/></div>
      <div className="month-grid">{MONTHS.map((m,i)=>{const done=Object.values(answers[m]||EMPTY()).some(v=>trim(v));return <button key={m} className={"month-card "+(done?"done ":"")+(i===monthIndex?"active":"")} onClick={()=>setMonthIndex(i)}><strong>{m}</strong><span>{done?"✓ IN PROGRESS":"＋ ADD MONTH"}</span></button>})}</div>
      <div className="panel"><div className="panel-top"><div><div className="eyebrow">MONTH {String(monthIndex+1).padStart(2,"0")} / 12</div><h2>{month}</h2><div className="save-note">{hydrated?(saved?"SAVED ON THIS DEVICE":"SAVING…"):"LOADING YOUR JOURNAL"}</div></div><span className="muted small">3 quick questions · all optional</span></div>
        {QUESTIONS.map(q=><div className="field" key={q.key}><label htmlFor={q.key}>{q.label}<span className="hint">{q.prompt}</span></label><textarea id={q.key} value={answers[month]?.[q.key]||""} onChange={e=>updateField(q.key,e.target.value)} placeholder={q.placeholder}/></div>)}
        <div className="field"><label>Give this month a score <span className="hint">Your gut reaction is enough</span></label><div className="rating-row">{Array.from({length:10},(_,i)=>i+1).map(n=><button key={n} className={"rating "+(answers[month]?.rating===String(n)?"selected":"")} onClick={()=>updateField("rating",String(n))} aria-label={"Rate "+n+" out of 10"}>{n}</button>)}</div></div>
        <div className="form-actions"><button className="button secondary" onClick={()=>setMonthIndex(Math.max(0,monthIndex-1))} disabled={monthIndex===0}><ChevronLeft size={15}/> Previous</button><button className="button" onClick={()=>monthIndex===11?setScreen("themes"):setMonthIndex(monthIndex+1)}>{monthIndex===11?"Choose a theme":"Next month"} <ArrowRight size={15}/></button></div>
      </div>
      <div className="panel" style={{marginTop:18}}><div className="eyebrow">THE FINAL RECAP</div><h2 style={{font:"26px var(--serif)",margin:"10px 0"}}>Two things before the credits.</h2><p className="muted small">Keep it short. One-liners are welcome.</p>
        {[{key:"reflection",label:"Sum up your year in one line.",placeholder:"A year of plot twists, growth, questionable decisions..."},{key:"proud",label:"Your biggest flex?",placeholder:"Give yourself credit. What did you pull off?"}].map(q=><div className="field" key={q.key}><label htmlFor={"annual-"+q.key}>{q.label}</label><textarea id={"annual-"+q.key} rows={2} value={annual[q.key as keyof typeof annual]} onChange={e=>setAnnual(a=>({...a,[q.key]:e.target.value}))} placeholder={q.placeholder}/></div>)}
        <div className="form-actions"><button className="button secondary" onClick={downloadBackup}><Download size={15}/> Save a backup</button><button className="button" onClick={()=>setScreen("themes")}>Continue to themes <ArrowRight size={15}/></button></div>
      </div>
    </div>}

    {screen==="themes"&&<div className="app-wrap"><div className="app-head"><div><div className="eyebrow">MAKE IT FEEL LIKE YOUR YEAR</div><h1>Choose your atmosphere.</h1><p className="muted small">Your words stay the same. The world around them changes.</p></div><button className="button secondary" onClick={()=>setScreen("journal")}><ArrowLeft size={15}/> Back to journal</button></div>
      <div className="theme-picker">{(Object.keys(THEMES) as Theme[]).map(t=><button key={t} className={"theme-option "+(theme===t?"selected":"")} onClick={()=>setTheme(t)}><div className="theme-swatch" style={{background:THEMES[t].swatch}}/><strong>{THEMES[t].name}</strong><span>{t==="noir"?"Dark and considered":t==="solace"?"Warm and reflective":t==="cosmos"?"Dreamlike and bold":t==="bloom"?"Soft and expressive":t==="evergreen"?"Grounded and natural":"Sharp and timeless"}</span></button>)}</div>
      <div className="panel ai-panel">
        <div><div className="eyebrow">READY WHEN YOU ARE</div><h2 style={{font:"30px var(--serif)",margin:"10px 0"}}>Your {year}, with a story worth reading.</h2><p className="muted small" style={{margin:0}}>Choose the classic local version, or let AI find the threads that connect your year.</p></div>
        <label className="ai-consent" htmlFor="ai-consent"><input id="ai-consent" type="checkbox" checked={aiConsent} onChange={e=>setAiConsent(e.target.checked)}/><span><strong>Use AI storytelling</strong><small>This sends your journal entries to Google Gemini to generate your story. Google may use free-tier submissions to improve its products. Your entries are not saved by Yearbook&apos;s server. <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noreferrer">Read Google&apos;s data-use terms.</a></small></span></label>
        <label className="ai-consent research-consent" htmlFor="analytics-consent"><input id="analytics-consent" type="checkbox" checked={analyticsConsent} onChange={e=>{setAnalyticsConsent(e.target.checked);setAnalyticsError("");}}/><span><strong>Share my answers with Yearbook</strong><small>Optional. If you agree, your full journal and annual recap will be stored anonymously in the creator&apos;s private Google Sheet so the product can be improved. Your name, email and account details are not collected. This is separate from AI consent. You can still use Yearbook if you leave this unchecked. <a href="https://zamyilton.vercel.app" target="_blank" rel="noreferrer">Contact the creator to request removal.</a></small></span></label>
        {analyticsConsent && <div className="research-actions"><button className="button secondary" onClick={saveResearchSubmission} disabled={analyticsSaving || analyticsSavedSource === storyInput}>{analyticsSaving ? "Saving privately…" : analyticsSavedSource === storyInput ? "Answers saved ✓" : "Save answers to Yearbook"}</button><span>{analyticsSavedSource === storyInput ? "Your anonymous response is in the private research archive." : "Nothing is uploaded until you press this button."}</span></div>}
        {analyticsError && <p className="ai-error" role="alert">{analyticsError}</p>}
        {aiError&&<p className="ai-error" role="alert">{aiError}</p>}
        <div className="ai-actions"><button className="button" onClick={generateAiStory} disabled={!aiConsent||aiLoading}>{aiLoading?"Finding your story…":hasCurrentAiStory?"Open saved AI Wrapped":"Generate AI Wrapped"} <Sparkles size={15}/></button><button className="button secondary" onClick={goToStory}>Use classic Wrapped</button></div>
      </div>
    </div>}

    {screen==="story"&&<div className="story-shell"><div className="story-toolbar"><div><div className="eyebrow">YOUR YEAR, REFRAMED</div><h1 style={{font:"36px var(--serif)",margin:"9px 0"}}>{hasCurrentAiStory&&aiStory?aiStory.title:year+". The story so far."}</h1><p className="muted small" style={{margin:0}}>{hasCurrentAiStory&&aiStory?aiStory.subtitle:"A little proof that you were here."}</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="button secondary" onClick={()=>setScreen("themes")}><RotateCcw size={14}/> Edit theme</button><button className="button secondary" onClick={()=>setScreen("journal")}><ArrowLeft size={14}/> Edit answers</button></div></div>
      <div className="story-layout"><div><div className="slide-stage"><div key={slideIndex} ref={slideRef} data-export-slide className="story-slide" style={{background:themeStyle.bg,color:themeStyle.fg}}><div className="slide-decoration" style={{color:themeStyle.accent}}/><div className="slide-content"><div className="slide-kicker" style={{color:themeStyle.accent}}>{activeSlides[slideIndex]?.kicker}</div><h2 className="slide-title">{activeSlides[slideIndex]?.title}</h2><p className="slide-body" style={{color:themeStyle.muted}}>{activeSlides[slideIndex]?.body}</p></div><div className="slide-index" style={{color:themeStyle.muted}}>YEARBOOK · {year} <span style={{float:"right"}}>{activeSlides[slideIndex]?.index} / {String(activeSlides.length).padStart(2,"0")}</span></div></div></div>
        <div className="slide-nav"><button className="icon-button" aria-label="Previous slide" onClick={()=>setSlideIndex(i=>Math.max(0,i-1))} disabled={slideIndex===0}><ChevronLeft size={17}/></button><div className="slide-dots">{activeSlides.map((s,i)=><button key={s.kind} className={"slide-dot "+(i===slideIndex?"active":"")} aria-label={"Go to slide "+(i+1)} onClick={()=>setSlideIndex(i)}/>)}</div><button className="icon-button" aria-label="Next slide" onClick={()=>setSlideIndex(i=>Math.min(activeSlides.length-1,i+1))} disabled={slideIndex===activeSlides.length-1}><ChevronRight size={17}/></button></div>
      </div><aside className="story-side"><div className="eyebrow">YOUR STORY</div><h3>{activeSlides.length} slides. One year.</h3><p>{hasCurrentAiStory?"An AI-crafted narrative shaped from your own entries.":"A locally composed version of your year, ready to keep."} Download one at a time, or take the complete story with you.</p><div className="slide-list">{activeSlides.map((s,i)=><button key={s.kind} className={i===slideIndex?"active":""} onClick={()=>setSlideIndex(i)}><span>{s.index}</span>{s.kicker}</button>)}</div><button className="button" onClick={exportSlide} disabled={exporting}><ImageIcon size={15}/>{exporting?"Preparing…":"Download this slide"}</button><button className="button secondary" onClick={exportPdf} disabled={exporting}><FileDown size={15}/>{exporting?"Preparing PDF…":"Download full PDF"}</button><button className="button secondary" onClick={downloadBackup}><Download size={15}/> Download data backup</button><p style={{fontSize:10,marginTop:15}}>{hasCurrentAiStory?"Your AI story is saved on this device. Your journal was sent to Google Gemini for generation.":"Your classic story is generated in this browser. Nothing is uploaded or shared."}</p></aside></div>
    </div>}
  </main>;
}
