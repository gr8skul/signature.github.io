/* All fixtures are invented test data, not real retail listings or official manufacturer data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FindExactlySamples=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const scenarios={
    webcam:{title:'Native 4K webcam',query:{category:'webcam',nativeResolution:'4K',fps:'30'},rows:[
      ['VisionWorks VX4 — native 4K','Category: Webcam\nBrand: VisionWorks\nModel: VX4\nNative resolution: 3840 × 2160\nNative frame rate: 30 fps','Category: Webcam\nBrand: VisionWorks\nModel: VX4\nNative resolution: 3840x2160\nNative frame rate: 30'],
      ['PixelMax U4 — 4K Ultra HD','Category: Webcam\nBrand: PixelMax\nModel: U4\nNative resolution: 1080p\nOutput resolution: 4K\nNative frame rate: 30 fps\nUpscaled to 4K','Category: Webcam\nBrand: PixelMax\nModel: U4\nNative resolution: 1920x1080\nNative frame rate: 30'],
      ['BrightLens Q4 — 4K ready','Category: Webcam\nBrand: BrightLens\nModel: Q4\nSupports 4K output\nNative frame rate: 30 fps',''],
      ['ClearFrame C40 — native 4K (seller claim)','Category: Webcam\nBrand: ClearFrame\nModel: C40\nNative resolution: 4K\nNative frame rate: 30 fps',''],
      ['OpticLab N4 — contradictory specs','Category: Webcam\nBrand: OpticLab\nModel: N4\nNative resolution: 4K\nNative resolution: 1080p\nNative frame rate: 30 fps','Category: Webcam\nBrand: OpticLab\nModel: N4\nNative resolution: 4K\nNative frame rate: 30'],
      ['VisionWorks VX4-S — wrong reference variant','Category: Webcam\nBrand: VisionWorks\nModel: VX4-S\n4K ready\nNative frame rate: 30 fps','Category: Webcam\nBrand: VisionWorks\nModel: VX4\nNative resolution: 4K\nNative frame rate: 30']
    ]},
    battery:{title:'Milwaukee M18 5 Ah',query:{category:'battery',brand:'Milwaukee',platform:'M18',voltage:'18 V',ah:'5 Ah'},rows:[
      ['Milwaukee M18 5.0 Ah — matching example','Category: Power tool battery\nBrand: Milwaukee\nModel: DEMO-M18-5\nPlatform: M18\nNominal voltage: 18 V\nBattery capacity: 5.0Ah','Category: Power tool battery\nBrand: Milwaukee\nModel: DEMO-M18-5\nPlatform: M18\nVoltage: 18\nCapacity: 5 Ah'],
      ['PowerVolt — battery for Milwaukee M18','Category: Power tool battery\nBrand: PowerVolt\nModel: PV18\nCompatible with Milwaukee M18\nVoltage: 18V\nCapacity: 5Ah','Category: Power tool battery\nBrand: PowerVolt\nModel: PV18\nPlatform: M18\nVoltage: 18\nCapacity: 5Ah'],
      ['Milwaukee M12 — wrong platform','Category: Battery\nBrand: Milwaukee\nModel: DEMO-M12-5\nPlatform: M12\nVoltage: 12V\nCapacity: 5Ah','Category: Battery\nBrand: Milwaukee\nModel: DEMO-M12-5\nPlatform: M12\nVoltage: 12V\nCapacity: 5Ah'],
      ['M18 compatible 5 Ah — brand unstated','Category: Battery\nCompatible with Milwaukee M18\nVoltage: 18V\nCapacity: 5Ah',''],
      ['Milwaukee M18 charger — not a battery','Category: Charger\nBrand: Milwaukee\nModel: DEMO-C18\nPlatform: M18\nVoltage: 18V',''],
      ['Milwaukee M18 5 Ah — seller claim only','Category: Battery\nBrand: Milwaukee\nModel: DEMO-UNCONFIRMED\nPlatform: M18\nVoltage: 18V\nCapacity: 5Ah','']
    ]},
    television:{title:'Native 4K television',query:{category:'television',nativeResolution:'4K'},rows:[
      ['ScreenWorks P4','Category: TV\nBrand: ScreenWorks\nModel: P4\nPanel resolution: 4K','Category: Television\nBrand: ScreenWorks\nModel: P4\nNative panel resolution: 3840x2160'],
      ['ScreenWorks HD4 — accepts 4K input','Category: TV\nBrand: ScreenWorks\nModel: HD4\nNative panel resolution: 1080p\nSupported resolution: 4K','Category: TV\nBrand: ScreenWorks\nModel: HD4\nNative panel resolution: 1080p'],
      ['TeleVista — 4K compatible','Category: TV\nBrand: TeleVista\nModel: T1\nSupports 4K',''],
      ['LightView — 4K panel claimed','Category: TV\nBrand: LightView\nModel: L4\nPanel resolution: 4K','']
    ]},
    storage:{title:'2 TB storage drive',query:{category:'storage',storage:'2 TB'},rows:[
      ['DataForge D2 — 2 TB','Category: Storage drive\nBrand: DataForge\nModel: D2\nActual capacity: 2000 GB\nInterface: USB 3.2','Category: Storage drive\nBrand: DataForge\nModel: D2\nActual capacity: 2 TB\nInterface: USB 3.2'],
      ['DataForge D1 — 2 TB series, 1 TB variant','Category: Storage drive\nBrand: DataForge\nModel: D1\nActual capacity: 1 TB','Category: Storage drive\nBrand: DataForge\nModel: D1\nCapacity: 1000 GB'],
      ['PocketDrive — up to 2 TB','Category: Storage drive\nBrand: PocketDrive\nModel: PD\nUp to 2 TB',''],
      ['PocketDrive P2 — 2 TB claimed','Category: Storage drive\nBrand: PocketDrive\nModel: P2\nActual capacity: 2 TB','']
    ]},
    amplifier:{title:'100 W continuous amplifier',query:{category:'amplifier',continuous:'100 W'},rows:[
      ['ToneLab R100 — rated 100 W','Category: Amplifier\nBrand: ToneLab\nModel: R100\nContinuous power: 100W\nPeak power: 200W','Category: Amplifier\nBrand: ToneLab\nModel: R100\nRMS power: 100 watts'],
      ['ToneLab P100 — peak 100 W','Category: Amplifier\nBrand: ToneLab\nModel: P100\n100W peak\nContinuous power: 25W','Category: Amplifier\nBrand: ToneLab\nModel: P100\nRMS power: 25 watts'],
      ['LoudBox — 100 W MAX','Category: Amplifier\nBrand: LoudBox\nModel: L100\n100 W max',''],
      ['SoundRun — 100 W RMS claim','Category: Amplifier\nBrand: SoundRun\nModel: S100\n100W RMS','']
    ]},
    tuner:{title:'Left-handed six-string bass tuners',query:{category:'tuner',instrument:'bass',strings:'6',handedness:'left',ratio:'1:61'},rows:[
      ['RatioLab L6 — six-string bass, left','Category: Tuning machine\nBrand: RatioLab\nModel: L6\nInstrument: bass\nString count: 6\nHandedness: left-handed\nGear ratio: 1:61','Category: Tuning machine\nBrand: RatioLab\nModel: L6\nInstrument: bass\nString count: 6\nHandedness: LH\nGear ratio: 61:1'],
      ['RatioLab R6 — right-hand set','Category: Tuning machine\nBrand: RatioLab\nModel: R6\nInstrument: bass\nStrings: 6\nHandedness: right\nGear ratio: 1:61','Category: Tuning machine\nBrand: RatioLab\nModel: R6\nInstrument: bass\nStrings: 6\nHandedness: right\nGear ratio: 1:61'],
      ['RatioLab G6 — guitar set','Category: Tuning machine\nBrand: RatioLab\nModel: G6\nInstrument: guitar\nStrings: 6\nHandedness: left\nGear ratio: 1:61',''],
      ['TuneWorks Bass 6 — ratio unstated','Category: Tuning machine\nBrand: TuneWorks\nModel: B6\nInstrument: bass\nStrings: 6\nHandedness: left','']
    ]},
    drill:{title:'Milwaukee M18 cordless drill',query:{category:'drill',brand:'Milwaukee',platform:'M18',voltage:'18 V'},rows:[
      ['Milwaukee M18 drill — matching example','Category: Cordless drill\nBrand: Milwaukee\nModel: DEMO-D18\nPlatform: M18\nVoltage: 18V','Category: Cordless drill\nBrand: Milwaukee\nModel: DEMO-D18\nPlatform: M18\nVoltage: 18V'],
      ['Milwaukee M18 impact driver','Category: Impact driver\nBrand: Milwaukee\nModel: DEMO-I18\nPlatform: M18\nVoltage: 18V',''],
      ['PowerVolt drill for Milwaukee M18','Category: Cordless drill\nBrand: PowerVolt\nModel: PV18\nCompatible with Milwaukee M18\nVoltage: 18V',''],
      ['Milwaukee M18 drill — seller claim','Category: Cordless drill\nBrand: Milwaukee\nModel: DEMO-X18\nPlatform: M18\nVoltage: 18V','']
    ]}
  };
  return scenarios;
});
