'use strict';
/* Daftar obat untuk fitur saran nama. Disusun manual (BUKAN data resmi BPOM), fokus obat psikiatri
   & pendukung yang umum di Indonesia. g = nama generik, b = merek dagang, c = golongan,
   f = bentuk sediaan, s = kekuatan per sediaan. Selalu cocokkan dengan kemasan/resep dokter. */
const OBAT_ID = [
  // Penstabil mood
  { g: 'Lithium carbonate', b: ['Frimania'], c: 'Penstabil mood', f: 'tablet', s: ['200 mg', '300 mg', '400 mg'] },
  { g: 'Asam valproat / Divalproex', b: ['Depakote', 'Depakote ER', 'Depakene', 'Valparin', 'Valparin XR', 'Convulex'], c: 'Penstabil mood / antikonvulsan', f: 'tablet', s: ['250 mg', '300 mg', '500 mg'] },
  { g: 'Carbamazepine', b: ['Tegretol', 'Tegretol CR', 'Bamgetol'], c: 'Penstabil mood / antikonvulsan', f: 'tablet', s: ['100 mg', '200 mg', '400 mg'] },
  { g: 'Lamotrigine', b: ['Lamictal', 'Lamitor'], c: 'Penstabil mood / antikonvulsan', f: 'tablet', s: ['25 mg', '50 mg', '100 mg'] },
  { g: 'Topiramate', b: ['Topamax'], c: 'Antikonvulsan', f: 'tablet', s: ['25 mg', '50 mg', '100 mg'] },
  // Antipsikotik atipikal
  { g: 'Quetiapine', b: ['Seroquel', 'Seroquel XR'], c: 'Antipsikotik atipikal', f: 'tablet', s: ['25 mg', '100 mg', '200 mg', '300 mg'] },
  { g: 'Olanzapine', b: ['Zyprexa', 'Zyprexa Zydis'], c: 'Antipsikotik atipikal', f: 'tablet', s: ['5 mg', '10 mg'] },
  { g: 'Risperidone', b: ['Risperdal', 'Rizodal', 'Persidal', 'Neripros'], c: 'Antipsikotik atipikal', f: 'tablet', s: ['1 mg', '2 mg', '3 mg', '4 mg'] },
  { g: 'Aripiprazole', b: ['Abilify'], c: 'Antipsikotik atipikal', f: 'tablet', s: ['5 mg', '10 mg', '15 mg'] },
  { g: 'Clozapine', b: ['Clozaril', 'Sizoril'], c: 'Antipsikotik atipikal', f: 'tablet', s: ['25 mg', '100 mg'] },
  { g: 'Amisulpride', b: ['Solian'], c: 'Antipsikotik atipikal', f: 'tablet', s: ['50 mg', '100 mg', '200 mg', '400 mg'] },
  { g: 'Paliperidone', b: ['Invega'], c: 'Antipsikotik atipikal', f: 'tablet', s: ['3 mg', '6 mg', '9 mg'] },
  // Antipsikotik tipikal & obat efek samping
  { g: 'Haloperidol', b: ['Haldol', 'Serenace'], c: 'Antipsikotik tipikal', f: 'tablet', s: ['0,5 mg', '1,5 mg', '2 mg', '5 mg'] },
  { g: 'Chlorpromazine', b: ['Promactil', 'Cepezet'], c: 'Antipsikotik tipikal', f: 'tablet', s: ['25 mg', '100 mg'] },
  { g: 'Trifluoperazine', b: ['Stelazine'], c: 'Antipsikotik tipikal', f: 'tablet', s: ['1 mg', '5 mg'] },
  { g: 'Trihexyphenidyl', b: ['Artane'], c: 'Atasi efek samping (kaku/tremor)', f: 'tablet', s: ['2 mg'] },
  { g: 'Propranolol', b: ['Inderal'], c: 'Atasi tremor / debar', f: 'tablet', s: ['10 mg', '40 mg'] },
  // ADHD
  { g: 'Methylphenidate', b: ['Concerta', 'Ritalin'], c: 'ADHD (stimulan)', f: 'tablet', s: ['10 mg', '18 mg', '27 mg', '36 mg', '54 mg'] },
  { g: 'Atomoxetine', b: ['Strattera'], c: 'ADHD (non-stimulan)', f: 'kapsul', s: ['10 mg', '18 mg', '25 mg', '40 mg', '60 mg'] },
  // Antidepresan
  { g: 'Sertraline', b: ['Zoloft'], c: 'Antidepresan', f: 'tablet', s: ['50 mg', '100 mg'] },
  { g: 'Escitalopram', b: ['Cipralex'], c: 'Antidepresan', f: 'tablet', s: ['5 mg', '10 mg', '20 mg'] },
  { g: 'Fluoxetine', b: ['Prozac', 'Kalxetin'], c: 'Antidepresan', f: 'kapsul', s: ['10 mg', '20 mg'] },
  { g: 'Paroxetine', b: ['Seroxat'], c: 'Antidepresan', f: 'tablet', s: ['20 mg'] },
  { g: 'Fluvoxamine', b: ['Luvox'], c: 'Antidepresan', f: 'tablet', s: ['50 mg', '100 mg'] },
  { g: 'Venlafaxine', b: ['Efexor XR'], c: 'Antidepresan', f: 'kapsul', s: ['37,5 mg', '75 mg', '150 mg'] },
  { g: 'Duloxetine', b: ['Cymbalta'], c: 'Antidepresan', f: 'kapsul', s: ['30 mg', '60 mg'] },
  { g: 'Mirtazapine', b: ['Remeron'], c: 'Antidepresan', f: 'tablet', s: ['15 mg', '30 mg'] },
  { g: 'Amitriptyline', b: ['Amitriptyline'], c: 'Antidepresan', f: 'tablet', s: ['25 mg'] },
  { g: 'Clomipramine', b: ['Anafranil'], c: 'Antidepresan', f: 'tablet', s: ['25 mg', '75 mg'] },
  // Ansietas & tidur
  { g: 'Alprazolam', b: ['Xanax', 'Xanax XR'], c: 'Antiansietas (benzodiazepin)', f: 'tablet', s: ['0,25 mg', '0,5 mg', '1 mg'] },
  { g: 'Clonazepam', b: ['Rivotril'], c: 'Antiansietas / antikonvulsan (benzodiazepin)', f: 'tablet', s: ['0,5 mg', '2 mg'] },
  { g: 'Diazepam', b: ['Valium'], c: 'Antiansietas (benzodiazepin)', f: 'tablet', s: ['2 mg', '5 mg'] },
  { g: 'Lorazepam', b: ['Ativan'], c: 'Antiansietas (benzodiazepin)', f: 'tablet', s: ['0,5 mg', '1 mg', '2 mg'] },
  { g: 'Bromazepam', b: ['Lexotan'], c: 'Antiansietas (benzodiazepin)', f: 'tablet', s: ['1,5 mg', '3 mg'] },
  { g: 'Clobazam', b: ['Frisium'], c: 'Antiansietas (benzodiazepin)', f: 'tablet', s: ['10 mg'] },
  { g: 'Zolpidem', b: ['Stilnox'], c: 'Obat tidur', f: 'tablet', s: ['5 mg', '10 mg'] },
  { g: 'Hydroxyzine', b: ['Iterax', 'Atarax'], c: 'Antiansietas / antihistamin', f: 'tablet', s: ['10 mg', '25 mg'] },
  { g: 'Melatonin', b: [], c: 'Suplemen tidur', f: 'tablet', s: ['3 mg', '5 mg'] },
  // Nyeri saraf / lain
  { g: 'Pregabalin', b: ['Lyrica'], c: 'Nyeri saraf / ansietas', f: 'kapsul', s: ['75 mg', '150 mg'] },
  { g: 'Gabapentin', b: ['Neurontin'], c: 'Antikonvulsan / nyeri saraf', f: 'kapsul', s: ['100 mg', '300 mg'] },
  // Suplemen
  { g: 'Omega-3', b: [], c: 'Suplemen', f: 'kapsul', s: ['500 mg', '1000 mg'] },
  { g: 'Vitamin D3', b: [], c: 'Suplemen', f: 'tablet', s: ['1000 IU', '5000 IU'] },
  { g: 'Vitamin B kompleks', b: ['Neurobion'], c: 'Suplemen', f: 'tablet', s: [] },
  { g: 'Magnesium', b: [], c: 'Suplemen', f: 'tablet', s: ['250 mg', '400 mg'] },
];
