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
	} from '#lib/synth.ts';

	// reaktiver Zustand.

	let shape = $state<WaveShape>('triangle'); // start wellenform
	let volume = $state(75); // start Lautstärke in prozent
	let fx = $state(25); // start hall (reverb) in prozent

	// speichert alle akltuelle gedrückten Noten z.b[c4, E4]
	let activeNotes = $state<string[]>([]);

	// aufteilung der tasten in black und white.
	const whiteKeys = PIANO_KEYS.filter((k) => k.white);
	const blackKeys = PIANO_KEYS.filter((k) => !k.white);

	// Noten starten & stoppen und verbind zum synth.ts

	function pressNote(note: string) {
		console.log('press:', note);
		// nru zur Liste hinzufügen, wenn die Note nicht schon aktiv ist;
		if (!activeNotes.includes(note)) {
			activeNotes = [...activeNotes, note];
		}

		// audio engien starten, beim ersten aufruf nutz ensure-audio.
		noteOn(note, { shape, volume, fx });
	}

	function releaseNote(note: string) {
		// notes aus array entfernen
		activeNotes = activeNotes.filter((k) => k !== note);
		// ton in tin.js ausklingen lassen
		noteOff(note);
	}

	// sicherheits funktion, stoppt alle Töne gleichzeitig, kann zumbeispiel beim fensterwechsel benutzt werden.
	function stopAll() {
		activeNotes = [];
		releaseAllNotes();
	}

	function ShapeChange(newShape: WaveShape) {
		shape = newShape; // UI-button als aktiv markieren
		setWaveform(newShape); // wellenform live in synth umstellen.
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
		if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;

		// passende klaviertaste finden zur computertaste

		const match = PIANO_KEYS.find((k) => k.key == e.key.toLowerCase());
		if (match) {
			e.preventDefault(); // verhindert default aktionen der browser auszuführen
			pressNote(match.note);
		}
	}

	function handleKeyUp(e: KeyboardEvent) {
		const match = PIANO_KEYS.find((i) => i.key == e.key.toLowerCase());
		if (match) {
			releaseNote(match.note);
		}
	}
</script>

<svelte:window onkeydown={handleKeyDown} onkeyup={handleKeyUp} onabort={stopAll} />
<main class="flex min-h-screen items-center justify-center bg-base-300 p-4">
	<section class="card w-full max-w-4xl border border-base-100 bg-base-200 shadow-2xl">
		<div class="card-body gap-6">
			<!-- Header -->
			<header class="flex items-center justify-between border-b border-base-300 pb-4">
				<div>
					<h1 class="card-title tracking-wider">WEB SYNTH</h1>
					
				</div>
				<span class="badge hidden badge-ghost sm:inline-flex">Maus · Touch · Tastatur</span>
			</header>

			<!-- Die 3 Regler -->
			<div class="grid grid-cols-1 gap-6 sm:grid-cols-3">
				<!-- 1. Shape -->
				<div class="space-y-2">
					<span class="block text-xs font-semibold uppercase opacity-60">Shape</span>
					<div class="grid grid-cols-4 gap-1.5">
						{#each WAVEFORMS as wf}
							<button
								type="button"
								onclick={() => ShapeChange(wf.id)}
								class="btn px-1 btn-sm {shape === wf.id ? 'btn-warning' : 'btn-neutral'}"
							>
								{wf.name}
							</button>
						{/each}
					</div>
				</div>

				<!-- 2. Volume -->
				<label class="block space-y-2">
					<span class="flex justify-between text-xs uppercase">
						<span class="font-semibold opacity-60">Volume</span>
						<span class="font-mono">{volume}%</span>
					</span>
					<input
						type="range"
						min="0"
						max="100"
						bind:value={volume}
						oninput={VolumeInput}
						class="range w-full range-warning range-sm"
					/>
				</label>

				<!-- 3. FX / Reverb -->
				<label class="block space-y-2">
					<span class="flex justify-between text-xs uppercase">
						<span class="font-semibold opacity-60">FX · Reverb</span>
						<span class="font-mono">{fx}%</span>
					</span>
					<input
						type="range"
						min="0"
						max="100"
						bind:value={fx}
						oninput={fxInput}
						class="range w-full range-warning range-sm"
					/>
				</label>
			</div>

			<!-- Klaviatur -->
			<div class="rounded-xl bg-base-300 p-3 sm:p-5">
				<div
					class="relative h-52 w-full touch-none select-none sm:h-64 md:h-72"
					role="group"
					aria-label="Klaviatur"
				>
					<!-- Weiße Tasten -->
					<div class="grid h-full grid-cols-8 gap-1 sm:gap-1.5">
						{#each whiteKeys as k}
							{@const isActive = activeNotes.includes(k.note)}
							<button
								type="button"
								aria-label="Taste {k.note}"
								onpointerdown={(e) => {
									e.preventDefault();
									pressNote(k.note);
								}}
								onpointerup={() => releaseNote(k.note)}
								onpointerleave={() => releaseNote(k.note)}
								onpointercancel={() => releaseNote(k.note)}
								class="relative flex cursor-pointer flex-col items-center justify-end rounded-b-xl border pb-3 transition-all duration-75
									{isActive
									? 'translate-y-0.5 border-warning bg-warning text-warning-content shadow-inner'
									: 'border-stone-300 bg-stone-100 text-stone-800 shadow-[0_4px_0_#a8a29e] hover:bg-white'}"
							>
								<span class="text-xs font-semibold sm:text-sm">{k.label}</span>
								<span class="mt-0.5 hidden font-mono text-[11px] uppercase opacity-60 sm:inline">
									{k.key}
								</span>
							</button>
						{/each}
					</div>

					<!-- Schwarze Tasten -->
					{#each blackKeys as k}
						{@const isActive = activeNotes.includes(k.note)}
						<button
							type="button"
							aria-label="Taste {k.note}"
							style="left: {k.left}%;"
							onpointerdown={(e) => {
								e.preventDefault();
								pressNote(k.note);
							}}
							onpointerup={() => releaseNote(k.note)}
							onpointerleave={() => releaseNote(k.note)}
							onpointercancel={() => releaseNote(k.note)}
							class="absolute top-0 z-10 flex h-[60%] w-[8%] cursor-pointer flex-col items-center justify-end rounded-b-lg border pb-2 transition-all duration-75 sm:pb-3
								{isActive
								? 'translate-y-0.5 border-warning bg-warning text-warning-content'
								: 'border-base-100 bg-neutral text-neutral-content shadow-lg hover:bg-neutral/80'}"
						>
							<span class="hidden font-mono text-[11px] uppercase sm:inline">{k.key}</span>
						</button>
					{/each}
				</div>

				
			</div>
		</div>
	</section>
</main>
