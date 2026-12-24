<script lang="ts">
    import {
        PIANO_KEYS,
        WAVEFORMS,
        noteOn,
        noteOff,
        releaseAllNotes,
        setWaveform,
        setVolume,
        setReverb,
        type WaveShape
    } from '$lib/synth';

    // reaktiver Zustand.

    let shape = $state<WaveShape>('triangle');  // start wellenform
    let volume = $state(75);                    // start Lautstärke in prozent
    let fx = $state(25);                        // start hall (reverb) in prozent

    // speichert alle akltuelle gedrückten Noten z.b[c4, E4]
    let activeNotes= $state<string[]>([]);

    // aufteilung der tasten in black und white.
    const whiteKeys = PIANO_KEYS.filter((k) => k.white);
    const blackKeys = PIANO_KEYS.filter((k) => !k.white);

    // Noten starten & stoppen und verbind zum synth.ts

    function pressNote(note:string) {

        // nru zur Liste hinzufügen, wenn die Note nicht schon aktiv ist;
        if(!activeNotes.includes(note)) {
            activeNotes = [... activeNotes, note];
        }

        // audio engien starten, beim ersten aufruf nutz ensure-audio.
        noteOn(note, {shape, volume, fx});
    }

    function releaseNote(note:string) {
        // notes aus array entfernen
        activeNotes = activeNotes.filter((k) => k !== note);
        // ton in tin.js ausklingen lassen
        noteOff(note);
    }

    // sicherheits funktion, stoppt alle Töne gleichzeitig, kann zumbeispiel beim fensterwechsel benutzt werden.
    function stopAll() {
        activeNote = [];
        releaseAllNotes();
    }

    function ShapeChange(newShape: WaveShape) {
        shape = newShape;           // UI-button als aktiv markieren
        setWaveform(newShape)       // wellenform live in synth umstellen.
    }

    function VolumeInput() {
        setVolume(volume);
    }

    function fxInput() {
        setReverb(fx);
    }

    // für tastatur steurung A-k & W;E;T;Z;U.
    function handleKeyDown(e: KeyboardEvent) {
        // e.repeat:verhindert dauerfeuer, wenn man eine taste gedrückt hält.
        if(e.repeat || e.metaKey || e.ctrKey || e.altKey) return;

        // passende klaviertaste finden zur computertaste

        const match = PIANO_KEYS.find((k) => k.key == e.key.toLowercase());
        if(match) {
            e.preventDefault(); // verhindert default aktionen der browser auszuführen
            pressNote(match.note);
        }
    }

    function handleKeyUp(e: KeyboardEvent) {
        const match = PIANO_KEYS.find((i)  => i.key == e.key.toLowerCase());
        if(match) {
            releaseNote(match.note);
        }
    }
</script>