const KEY = 'dopamine-tracker-v1';
export type Entry = {
    id: string;
    date: string;
    activity: string;
    level: "LOW" | "MEDIUM" | "HIGH";
    duration: number;
    mood: "😌" | "😊" | "🙂" | "😐" | "😞" | "😡";
    score: number;
    note?: string;
};


export function load(): Entry[] {
    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return [];
        const data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];
        return data as Entry[];

    } catch {
        return [];
    }
}

export function save (entries: Entry[]) {
    localStorage.setItem(KEY, JSON.stringify(entries));
}

export function exportJSON(): string {
    return JSON.stringify(load(), null, 2);
}
export function importJSON(text: string) {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error('Invalid data format');
    save(parsed as Entry[]);
}
export function clearAll() {
    localStorage.removeItem(KEY);
}