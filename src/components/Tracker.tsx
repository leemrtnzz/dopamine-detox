import React, { useEffect, useMemo, useState } from "react";
import type { Entry } from "../lib/store";
import { load, save, exportJSON, importJSON, clearAll } from "../lib/store";
import swal from "sweetalert2";

const MOODS: Entry["mood"][] = ["😌","😊","🙂","😐","😞","😡"];
const todayISO = () => new Date().toISOString().slice(0,10);

function uuid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function Tracker() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [date, setDate] = useState(todayISO());
  const [activity, setActivity] = useState("");
  const [level, setLevel] = useState<Entry["level"]>("LOW");
  const [duration, setDuration] = useState<number>(0);
  const [mood, setMood] = useState<Entry["mood"]>("😌");
  const [score, setScore] = useState<number>(3);
  const [note, setNote] = useState("");

  useEffect(() => {
    setEntries(load());
  }, []);

  useEffect(() => {
    save(entries);
  }, [entries]);

  const totals = useMemo(() => {
    const sumBy = (l: Entry["level"]) => entries.filter(e=>e.level===l).length;
    const minutes = entries.reduce((a,b)=>a+(b.duration||0),0);
    const avgScore = entries.length ? Math.round(entries.reduce((a,b)=>a+(b.score||0),0)/entries.length*10)/10 : 0;
    return { low: sumBy("LOW"), med: sumBy("MEDIUM"), high: sumBy("HIGH"), minutes, avgScore };
  }, [entries]);

  const weekTrend = useMemo(() => {
    // ringkas: rata-rata skor per tanggal (7 hari terakhir)
    const map = new Map<string, {sum:number, n:number}>();
    const start = new Date(); start.setDate(start.getDate()-6);
    const last7 = entries.filter(e => new Date(e.date) >= start);
    for (const e of last7) {
      const k = e.date;
      const v = map.get(k) || {sum:0,n:0};
      v.sum += e.score; v.n += 1;
      map.set(k, v);
    }
    return Array.from(map.entries())
      .sort(([a],[b]) => a.localeCompare(b))
      .map(([d,v]) => ({ date:d, avg: Math.round((v.sum/v.n)*10)/10 }));
  }, [entries]);

  function addEntry() {
    if (!activity.trim()) return;
    const newEntry: Entry = {
      id: uuid(),
      date, activity: activity.trim(),
      level, duration: Number(duration||0),
      mood, score: Number(score||1),
      note: note?.trim() || undefined,
    };
    setEntries(prev => [newEntry, ...prev]);
    setActivity(""); setDuration(0); setNote("");
  }

  function remove(id: string) {
    setEntries(prev => prev.filter(e => e.id !== id));
  }

  function wipe() {
    swal.fire({
      title: "Hapus semua data?",
      text: "Ini tidak bisa dibatalkan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Hapus",
      cancelButtonText: "Batal"
    }).then(result => {
      if (result.isConfirmed) {
        clearAll();
        setEntries([]);
      }
    });
  }

  function onExport() {
    const blob = new Blob([exportJSON()], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "dopamine-tracker.json"; a.click();
    URL.revokeObjectURL(url);
  }

  function onImport(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      try { importJSON(String(fr.result)); setEntries(load()); }
      catch { alert("File tidak valid"); }
    };
    fr.readAsText(file);
  }

  return (
    <div>
      <Information />
      <Form
        date={date} setDate={setDate}
        activity={activity} setActivity={setActivity}
        level={level} setLevel={setLevel}
        duration={duration} setDuration={setDuration}
        mood={mood} setMood={setMood}
        score={score} setScore={setScore}
        note={note} setNote={setNote}
        onAdd={addEntry}
      />
      <Stats totals={totals} weekTrend={weekTrend} />

      <List entries={entries} onRemove={remove} onExport={onExport} onImport={onImport} onWipe={wipe} totals={totals} weekTrend={weekTrend} />
    </div>
  );
}

function Information() {
  return (
    <section className="w-full bg-purple-100 mb-5 rounded-xl md:max-w-2xl lg:max-w-6xl">
      <div className="max-w-4xl mx-auto p-4 pt-10">
        <h1 className="text-3xl font-bold mb-5">Information</h1>
        <div className="grid grid-cols-1 w-full">     
          <div className="flex flex-col text-start mb-5">
            <table className="w-full">
              <thead>
                <tr>
                  <th>Level</th>
                  <th>description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-green-600 text-center">LOW</td>
                  <td className="text-center p-2">Aktivitas yang menenangkan, efek dopaminnya kecil tapi stabil.</td>
                </tr>
                <tr>
                  <td className="text-yellow-600 text-center">MEDIUM</td>
                  <td className="text-center p-2">Aktivitas fokus/produktif, cukup menstimulasi tapi tetap sehat.</td>
                </tr>
                <tr>
                  <td className="text-red-600 text-center">HIGH</td>
                  <td className="text-center p-2">Aktivitas yang sangat cepat kasih reward, sering bikin kecanduan.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-2 gap-4 mb-5">
          <div className="flex flex-col text-start">
           <ul>
            <li>😌 - Tenang puas</li>
            <li>😊 - Bahagia</li>
            <li>🙂 - Biasa aja</li>
            <li>😐 - Kosong lelah</li>
            <li>😞 - Menyesal/lelah</li>
            <li>😡 - Stres/kesal</li>
          </ul>
          </div>
          <div className="flex flex-col text-start">
            <ul>
            <li className="text-green-600">1-3 - Low dopamine (calm)</li>
            <li className="text-yellow-600">4-6 - Balanced dopamine</li>
            <li className="text-red-600">7-10 - High dopamine (spike)</li>
          </ul>
          </div>
        </div>
        
       </div>
    </section>
  )
}

function Form(props: any) {
  const {
    date, setDate, activity, setActivity, level, setLevel,
    duration, setDuration, mood, setMood, score, setScore, note, setNote, onAdd
  } = props;
  
  return (
    <>
    <section className="md:hidden flex flex-col
  bg-purple-100 rounded-xl p-12 mb-12 gap-8
  w-full md:max-w-4xl lg:max-w-6xl mx-auto
  justify-center items-center">

  {/* Row input utama */}
  <div className="grid grid-cols-1 items-end justify-center gap-6 w-full">
    <div className="flex flex-col">
      <label className="mb-2">Date</label>
      <input className="border-2 p-2 rounded-md" type="date"
             value={date} onChange={e=>setDate(e.target.value)} />
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Activity</label>
      <input className="border-2 p-2 rounded-md" type="text"
             placeholder="(ex. Running, Scroll IG, Ngoding)"
             value={activity} onChange={e=>setActivity(e.target.value)} />
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Level</label>
      <select className="border-2 p-2 rounded-md"
              value={level} onChange={e=>setLevel(e.target.value)}>
        <option value="LOW">LOW</option>
        <option value="MEDIUM">MEDIUM</option>
        <option value="HIGH">HIGH</option>
      </select>
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Duration (Minutes)</label>
      <input type="number" min={0}
             className="border-2 p-2 rounded-md"
             placeholder="Duration (minutes)"
             value={duration} onChange={e=>setDuration(Number(e.target.value))} />
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Mood</label>
      <select className="border-2 p-2 rounded-md"
              value={mood} onChange={e=>setMood(e.target.value)}>
        {MOODS.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Score (1-10)</label>
      <input type="number" min={1} max={10}
             className="border-2 p-2 rounded-md"
             value={score} onChange={e=>setScore(Number(e.target.value))}
             title="Dopamine score 1..10" />
    </div>
  </div>

  {/* Note + Submit */}
  <div className="flex flex-col gap-4 w-full">
    <div className="flex flex-col w-full">
      <label className="mb-2">Note (optional)</label>
      <textarea className="border-2 p-2 rounded-md w-full h-32"
        placeholder="Note (optional): why the mood, context, triggers, etc."
        value={note} onChange={e=>setNote(e.target.value)} rows={2} />
    </div>

    <div className="flex justify-center">
      <button onClick={onAdd}
        className={`bg-green-500 text-white rounded-md px-4 py-2 hover:bg-green-800 duration-200 ease-in-out ${!activity || !level || !duration || !mood || !score ? "cursor-not-allowed" : ""}`}
        disabled={!activity || !level || !duration || !mood || !score}>
        Submit
      </button>
    </div>
  </div>
</section>
    <section className="hidden md:flex flex-col
  bg-purple-100 rounded-xl p-12 mb-12 gap-8
  w-full md:max-w-2xl lg:max-w-6xl mx-auto
  justify-center items-center">

  {/* Row input utama */}
  <div className="flex flex-wrap items-end justify-center gap-6 w-full">
    <div className="flex flex-col">
      <label className="mb-2">Date</label>
      <input className="border-2 p-2 rounded-md" type="date"
             value={date} onChange={e=>setDate(e.target.value)} />
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Activity</label>
      {/* w-2xs bukan class default Tailwind → ganti ke w-64 */}
      <input className="border-2 p-2 w-64 rounded-md" type="text"
             placeholder="(ex. Running, Scroll IG, Ngoding)"
             value={activity} onChange={e=>setActivity(e.target.value)} />
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Level</label>
      <select className="border-2 p-2 rounded-md"
              value={level} onChange={e=>setLevel(e.target.value)}>
        <option value="LOW">LOW</option>
        <option value="MEDIUM">MEDIUM</option>
        <option value="HIGH">HIGH</option>
      </select>
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Duration (Minutes)</label>
      <input type="number" min={0}
             className="border-2 p-2 rounded-md"
             placeholder="Duration (minutes)"
             value={duration} onChange={e=>setDuration(Number(e.target.value))} />
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Mood</label>
      <select className="border-2 p-2 rounded-md"
              value={mood} onChange={e=>setMood(e.target.value)}>
        {MOODS.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
    </div>

    <div className="flex flex-col">
      <label className="mb-2">Score (1-10)</label>
      <input type="number" min={1} max={10}
             className="border-2 p-2 rounded-md"
             value={score} onChange={e=>setScore(Number(e.target.value))}
             title="Dopamine score 1..10" />
    </div>
  </div>

  {/* Note + Submit */}
  <div className="flex flex-col gap-4 w-full">
    <div className="flex flex-col w-full">
      <label className="mb-2">Note (optional)</label>
      <textarea className="border-2 p-2 rounded-md w-full h-32"
        placeholder="Note (optional): why the mood, context, triggers, etc."
        value={note} onChange={e=>setNote(e.target.value)} rows={2} />
    </div>

    <div className="flex justify-center">
      <button onClick={onAdd}
        className={`bg-green-500 text-white rounded-md px-4 py-2 hover:bg-green-800 duration-200 ease-in-out ${!activity || !level || !duration || !mood || !score ? "opacity-50 cursor-not-allowed" : ""}`}
        disabled={!activity || !level || !duration || !mood || !score}>
        Submit
      </button>
    </div>
  </div>
</section>
</>

  );
}

function Stats({ totals, weekTrend }:{ totals:any, weekTrend:{date:string,avg:number}[] }) {
  return (
    <div className="hidden">
      <div style={{marginTop:16, padding:"12px 0", borderTop:"1px solid #1f2937", borderBottom:"1px solid #1f2937"}}>
        <div style={{display:"flex", gap:16, flexWrap:"wrap"}}>
        </div>
      <div style={{marginTop:12}} className="muted">
        Tren 7 hari (rata-rata skor): {weekTrend.map(w => `${w.date}:${w.avg}`).join(" · ") || "—"}
      </div>
    </div>
    </div>
  );
}

function List({ entries, onRemove, onExport, onImport, onWipe, totals, weekTrend }:{ entries: Entry[]; onRemove:(id:string)=>void; onExport?: ()=>void; onImport?: (e:React.ChangeEvent<HTMLInputElement>)=>void; onWipe?:()=>void; totals:any; weekTrend:{date:string,avg:number}[] }) {
  if (!entries.length) return (
    <>
  <section className="md:hidden flex flex-col bg-purple-100 rounded-xl p-12">
    <label htmlFor="import" className="cursor-pointer bg-blue-500 text-white rounded-md px-4 py-2 hover:bg-blue-800 duration-200 ease-in-out mb-12">Import JSON</label>
        <input type="file" accept="application/json" onChange={onImport} className="hidden" id="import" />
    <p className="text-center text-gray-600">No data yet. Add an activity to start tracking!</p>
  </section>
  <section className="hidden md:flex flex-col bg-purple-100 w-full rounded-xl p-12">
    <label htmlFor="import" className="cursor-pointer bg-blue-500 text-white rounded-md px-4 py-2 hover:bg-blue-800 duration-200 ease-in-out mb-12">Import JSON</label>
        <input type="file" accept="application/json" onChange={onImport} className="hidden" id="import" />
    <p className="text-center text-gray-600">No data yet. Add an activity to start tracking!</p>
  </section>
  </>
);
  return (
    <>

    <section className="grid grid-cols-1 md:hidden bg-purple-100 max-w-[400px] rounded-xl p-12">
      <div className="flex flex-row justify-center items-center gap-4">
        <button onClick={onExport} className="bg-green-500 text-white rounded-md px-4 py-2 hover:bg-green-800 duration-200 ease-in-out mb-12">Export JSON</button>
        <button onClick={onWipe} className="bg-red-500 text-white rounded-md px-4 py-2 hover:bg-red-800 duration-200 ease-in-out mb-12">Hapus Semua</button>
      </div>
      <h1 className="mb-12 text-sm font-bold">Trend 7 Days (mean score): {weekTrend.map(w => `${w.date} : ${w.avg}`).join(" · ") || "—"}</h1>
      
    <div className="overflow-scroll border-2 rounded-md">
    <table className="text-left">
        <thead className="border-b-2 border-gray-300 pb-4 mb-4">
          <tr>
            <th className="p-6">Date</th>
            <th className="p-6">Activity</th>
            <th className="p-6">Level</th>
            <th className="p-6">Duration</th>
            <th className="p-6">Mood</th>
            <th className="p-6">Score</th>
            <th className="p-6">Note</th>
            <th className="p-6">Action</th>
          </tr>
        </thead>
          <tbody>
              {entries.map(e => (
                <tr key={e.id}>
                  <td className="p-6 min-w-[150px]">{e.date}</td>
                  <td className="p-6">{e.activity}</td>
                  <td className={`p-6 ${e.level === "HIGH" ? "text-red-600" : e.level === "MEDIUM" ? "text-yellow-600" : "text-green-600"}`}>{e.level}</td>
                  <td className="p-6">{e.duration} M</td>
                  <td className="p-6">{e.mood}</td>
                  <td className="p-6">{e.score}</td>
                  <td className="p-6 min-w-[250px] whitespace-normal wrap-break-word">{e.note ? e.note : "-"}</td>
                  <td className="pt-2 pb-2"><button onClick={() => onRemove(e.id)} className="rounded-md"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" className="w-6 h-6 text-red-600 hover:text-red-800">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
                  </button></td>
                </tr>
              ))}
            </tbody>
      </table>
</div>
    </section>

    <section className="hidden md:flex flex-col bg-purple-100 w-full md:max-w-2xl mx-auto lg:max-w-6xl rounded-xl p-12 overflow-auto">
      <div className="flex flex-row gap-4">
        <button onClick={onExport} className="bg-green-500 text-white rounded-md px-4 py-2 hover:bg-green-800 duration-200 ease-in-out mb-12">Export JSON</button>
        <button onClick={onWipe} className="bg-red-500 text-white rounded-md px-4 py-2 hover:bg-red-800 duration-200 ease-in-out mb-12">Hapus Semua</button>
      </div>
      <h1 className="mb-12 text-xl font-bold">Trend 7 Days (mean score): {weekTrend.map(w => `${w.date} : ${w.avg}`).join(" · ") || "—"}</h1>
      <table className="w-full text-left">
        <thead className="border-b-2 border-gray-300 pb-4 mb-4">
          <tr>
            <th className="p-4">Date</th>
            <th className="p-4">Activity</th>
            <th className="p-4">Level</th>
            <th className="p-4">Duration</th>
            <th className="p-4">Mood</th>
            <th className="p-4">Score</th>
            <th className="p-4">Note</th>
            <th className="p-4">Action</th>
          </tr>
        </thead>
          <tbody>
              {entries.map(e => (
                <tr key={e.id}>
                  <td className="p-4">{e.date}</td>
                  <td className="p-4">{e.activity}</td>
                  <td className={`p-4 ${e.level === "HIGH" ? "text-red-600" : e.level === "MEDIUM" ? "text-yellow-600" : "text-green-600"}`}>{e.level}</td>
                  <td className="p-4">{e.duration} M</td>
                  <td className="p-4">{e.mood}</td>
                  <td className="p-4">{e.score}</td>
                  <td className="p-4">{e.note ? e.note : "-"}</td>
                  <td className="p-4 pt-2 pb-2"><button onClick={() => onRemove(e.id)} className="rounded-md"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" className="w-6 h-6 text-red-600 hover:text-red-800">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
                  </button></td>
                </tr>
              ))}
            </tbody>
      </table>
    </section>
    </>
    
  );
}
