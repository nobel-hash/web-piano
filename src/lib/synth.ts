import * as Tone from 'tone'

// die 4 wellenformen
export type WaveShape = 'sine' | 'triangle' | 'sawtooth' | 'square';

// struktur der klaviertaste

export interface PianoKey {
    note: string;           // fertige note inklusive oktaven
    label: string;          //  anzeige auf der taste
    key: string;            // zugehörige taste auf tastatur
    white: boolean;
    left?:number;           // postion von links in %, nur für schwarze tasten
}


// die drei regler

export interface SynthSettings {
    shape: WaveShape;
    volume: number;         // von 0 bis 100%
    fx: number;             // von 0 bis 100%
}

// 13 tasten, 8 weisse, 5 schwarze für eine komplete oktave
export const PIANO_KEYS: PianoKey[] = [
	{ note: 'C4', label: 'C', key: 'a', white: true },
	{ note: 'C#4', label: 'C#', key: 'w', white: false, left: 8.5 },
	{ note: 'D4', label: 'D', key: 's', white: true },
	{ note: 'D#4', label: 'D#', key: 'e', white: false, left: 21 },
	{ note: 'E4', label: 'E', key: 'd', white: true },
	{ note: 'F4', label: 'F', key: 'f', white: true },
	{ note: 'F#4', label: 'F#', key: 't', white: false, left: 46 },
	{ note: 'G4', label: 'G', key: 'g', white: true },
	{ note: 'G#4', label: 'G#', key: 'z', white: false, left: 58.5 },
	{ note: 'A4', label: 'A', key: 'h', white: true },
	{ note: 'A#4', label: 'A#', key: 'u', white: false, left: 71 },
	{ note: 'B4', label: 'B', key: 'j', white: true },
	{ note: 'C5', label: 'C', key: 'k', white: true }
];


// optionen für shaperegler mit anzeige namen

export const WAVEFORMS: {id: WaveShape; name: string} [] = [
    {id: 'sine', name: 'Sine'},
    {id: 'triangle', name: 'Triangle'},
    {id: 'sawtooth', name: 'Saw'},
    {id: 'square', name: 'Square'}
]

// synth mehrere tone spielen kann gleichzeitig
let synth: Tone.PolySynth | null = null;
let reverb: Tone.Reverb | null = null;

// verhinedert dopplete initialisierung, falls beim allerersten snschlag meherere taten gleichzeitig gedrückt werden. Da der audio engine zumstarten nur einen braucht.
let initPromise: Promise<void> | null = null;

/**
 speichert alle gerade gedrückten noten
 verhindert doppltes auslösen und hängede töne
 */
const heldNotes = new Set<string>();

// Audio setup beim starten der browser
async function ensureAudio({shape, volume, fx}: SynthSettings) {
    // zuerst AudioContext freigeben (wcihtig für mobile safari: von anderen awaits)
    if(Tone.getContext().state !== 'running') {
        await Tone.start();
    }

    if (!initPromise) {
        initPromise = (async () => {
            reverb = new Tone.Reverb({decay: 2.5, wet: (fx/100) * 0.85}).toDestination();
            synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: {type: shape},
                    envelope: {attack: 0.02, decay: 0.18, sustain: 0.65, release: 0.45}
            }).connect(reverb);
            applyVolume(volume);

            await reverb.ready;

        })();
    }
    await initPromise;

}

// wandekt die prozent angabe aus dem slider in dezibel für ton.js.
function applyVolume(prozent: number) {
    if(!synth)
        return;

    if (prozent <= 0) {

        // allle geplaten lautstärke änderungen ab jetzt gestoppt werden sollen
        synth.volume.cancelScheduledValues(Tone.now());

        synth.volume.value= -Infinity;
    } else {
            const db = -36 + (prozent/100) * 36;
            // weicher Übergang innerhalb 30ms
            synth.volume.rampTo(db, 0.03);
    }
}

export async function noteOn(note: string, settings: SynthSettings) {
    // wenn schon gehalten dann nicht nochmal abspielen
    if(heldNotes.has(note))
        return;
    heldNotes.add(note);
    await ensureAudio(settings);

    // Nach dem await erneut überprüfen: wurde die taste währenddessen schon losgelassen,
    // starten wir keinen hängenden Ton
    if (heldNotes.has(note) && synth) {
        //heldNotes.delete(note);
        synth?.triggerAttack(note);
    }
}

export function noteOff(note: string) {
    if (!heldNotes.has(note))
        return;
    heldNotes.delete(note);
    synth?.triggerRelease(note);
}

export function releaseAllNotes() {
    heldNotes.clear();
    synth?.releaseAll();
}

export function setWaveform(shape: WaveShape) {
    synth?.set({oscillator: {type: shape}});
}

export function setVolume(percent: number) {
    applyVolume(percent);
}

// * Regelt den Hall-Anteil (0–100 % -> max. 85 % Wet) mit 30 ms Übergang gegen Knacksen.
export function setReverb(percent: number) {
    reverb?.wet.rampTo((percent / 100) *0.85, 0.03);
}






