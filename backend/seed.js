require('dotenv').config();
const mongoose = require('mongoose');
const { Producto } = require('./models');

mongoose.connect(process.env.MONGO_URI)
  .then(() => { console.log('📦 Conectado...'); importarDatos(); })
  .catch(err => console.error('Error:', err));

// ─── BASE COMPLETA DESDE CSV ───────────────────────────────────────────────
const catalogo = [
  // ── RENTAS ──
  { codigo:'REN-ULTRA',    descripcion:'RENTA ULTRASONIDO VASCULAR',            tipo:'renta',     referencia:'',              precioSanAngel:0,      precioStarMedica:5000  },
  { codigo:'REN-BOTA',     descripcion:'RENTA BOTA DE COMPRESIÓN',              tipo:'renta',     referencia:'',              precioSanAngel:0,      precioStarMedica:4400  },
  { codigo:'REN-PENUMBRA', descripcion:'RENTA EQUIPO PENUMBRA',                 tipo:'renta',     referencia:'',              precioSanAngel:20600,  precioStarMedica:20672 },
  { codigo:'REN-IVUS',     descripcion:'RENTA ULTRASONIDO INTRAVASCULAR',       tipo:'renta',     referencia:'',              precioSanAngel:29080,  precioStarMedica:0     },
  { codigo:'REN-EKKOS',    descripcion:'RENTA SISTEMA DE TROMBECTOMÍA EKKOS',   tipo:'renta',     referencia:'',              precioSanAngel:0,      precioStarMedica:130000},

  // ── CONSUMIBLES ──
  { codigo:'90554702-02',  descripcion:'GUÍA AMPLATZ SUPER STIFF 035X260',      tipo:'consumible',referencia:'M001465020',    lote:'35222195',  caducidad:'2027-11-05', precioSanAngel:0,     precioStarMedica:5500   },
  { codigo:'CAT-MPA5FR',   descripcion:'CATETER MPA 5FR',                        tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:3190,  precioStarMedica:1418   },
  { codigo:'GUIA-HIDRO-1', descripcion:'GUÍA HIDROFÍLICA 035X260',              tipo:'consumible',referencia:'RF*GA35263M',   lote:'250723',    caducidad:'2023-07-25', precioSanAngel:0,     precioStarMedica:2600   },
  { codigo:'GUIA-HIDRO-2', descripcion:'GUÍA HIDROFÍLICA 035X260',              tipo:'consumible',referencia:'RF*GA35263M',   lote:'250901',    caducidad:'2027-08-31', precioSanAngel:0,     precioStarMedica:2600   },
  { codigo:'BALON',        descripcion:'BALÓN',                                  tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:28500, precioStarMedica:28500  },
  { codigo:'INSUF-PRESTO', descripcion:'INSUFLADOR PRESTO 40/30',               tipo:'consumible',referencia:'ID4030',         lote:'ID2509177X',caducidad:'2028-09-26', precioSanAngel:3900,  precioStarMedica:2600   },
  { codigo:'INSUF-ENCORE', descripcion:'INSUFLADOR ENCORE 26',                  tipo:'consumible',referencia:'M001151050',    lote:'38249159',  caducidad:'2027-12-23', precioSanAngel:3900,  precioStarMedica:2600   },
  { codigo:'INTRO-7FR',    descripcion:'INTRODUCTOR 7FR',                        tipo:'consumible',referencia:'RS*R70N10MQ',   lote:'250324',    caducidad:'2027-08-31', precioSanAngel:0,     precioStarMedica:1800   },
  { codigo:'INTRO-5FR',    descripcion:'INTRODUCTOR 5FR',                        tipo:'consumible',referencia:'RS*R50N10MQ',   lote:'250818',    caducidad:'2028-01-31', precioSanAngel:0,     precioStarMedica:1800   },
  { codigo:'INTRO-12FR',   descripcion:'INTRODUCTOR 12FR',                       tipo:'consumible',referencia:'98120110',      lote:'SP9825071601',caducidad:'2028-07-22',precioSanAngel:0,    precioStarMedica:0      },
  { codigo:'INTRO-8FR',    descripcion:'INTRODUCTOR 8FR',                        tipo:'consumible',referencia:'RS*R80N10MQ',   lote:'240320',    caducidad:'2026-08-31', precioSanAngel:0,     precioStarMedica:1800   },
  { codigo:'INTRO-6FR',    descripcion:'INTRODUCTOR 6FR',                        tipo:'consumible',referencia:'RS*R60N10MQ',   lote:'250808',    caducidad:'2028-01-31', precioSanAngel:0,     precioStarMedica:1800   },
  { codigo:'INTRO-10FR',   descripcion:'INTRODUCTOR 10FR',                       tipo:'consumible',referencia:'504-610X',      lote:'18519448',  caducidad:'2028-09-30', precioSanAngel:2940,  precioStarMedica:1800   },
  { codigo:'STENT-VENOSO', descripcion:'STENT VENOSO',                           tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:97900, precioStarMedica:88998  },
  { codigo:'CAT-MACH8FR',  descripcion:'CATETER MACH 8FR',                       tipo:'consumible',referencia:'53810084',      lote:'SP5325052706',caducidad:'2028-05-28',precioSanAngel:4850, precioStarMedica:4800   },
  { codigo:'FILTRO-ALN-F', descripcion:'FILTRO DE VENA CAVA ALN FEMORAL',       tipo:'consumible',referencia:'FF.HOOK',        lote:'',          caducidad:'',           precioSanAngel:0,     precioStarMedica:37825  },
  { codigo:'FILTRO-ALN-Y', descripcion:'FILTRO DE VENA CAVA ALN YUGULAR',       tipo:'consumible',referencia:'FJ.HOOK',        lote:'',          caducidad:'',           precioSanAngel:0,     precioStarMedica:44500  },
  { codigo:'FILTRO-COOK',  descripcion:'FILTRO DE VENA CAVA COOK',               tipo:'consumible',referencia:'G34504',         lote:'',          caducidad:'',           precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'GUIA-ADV',     descripcion:'GUÍA ADVANTAGE 035X260',                tipo:'consumible',referencia:'RA*CA35265CM',   lote:'',          caducidad:'',           precioSanAngel:13500, precioStarMedica:9699   },
  { codigo:'AGUJA-PUN',    descripcion:'AGUJA DE PUNCIÓN',                       tipo:'consumible',referencia:'AD18T71W',      lote:'H3119450',  caducidad:'2027-12-10', precioSanAngel:450,   precioStarMedica:350    },
  { codigo:'CAT-COBRA5FR', descripcion:'CATETER COBRA 5FR',                      tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:3950,  precioStarMedica:0      },
  { codigo:'ESPYLAR-8-45', descripcion:'INTRODUCTOR LARGO ESPYLAR 8FR 45CM',    tipo:'consumible',referencia:'401-845M',       lote:'18404061',  caducidad:'2027-12-31', precioSanAngel:9500,  precioStarMedica:8652   },
  { codigo:'ESPYLAR-8-55', descripcion:'INTRODUCTOR LARGO ESPYLAR 8FR 55CM',    tipo:'consumible',referencia:'401-855M',       lote:'18526782',  caducidad:'2028-10-31', precioSanAngel:0,     precioStarMedica:8652   },
  { codigo:'ESPYLAR-7-45', descripcion:'INTRODUCTOR LARGO ESPYLAR 7FR 45CM',    tipo:'consumible',referencia:'401-745M',       lote:'18515902',  caducidad:'2028-09-30', precioSanAngel:0,     precioStarMedica:8652   },
  { codigo:'RUBICON-014',  descripcion:'CATETER DE SOPORTE RUBICON 014X150',    tipo:'consumible',referencia:'H74939212014150',lote:'31512212',  caducidad:'2026-04-26', precioSanAngel:9800,  precioStarMedica:11500  },
  { codigo:'RUBICON-035',  descripcion:'CATETER DE SOPORTE RUBICON 035X150',    tipo:'consumible',referencia:'H74939240035150',lote:'37539040',  caducidad:'2028-09-23', precioSanAngel:0,     precioStarMedica:11500  },
  { codigo:'SONDA-IVUS',   descripcion:'SONDA IVUS',                             tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:55000, precioStarMedica:0      },
  { codigo:'COIL-MICRO',   descripcion:'COIL MICROPLEX',                         tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:30500, precioStarMedica:0      },
  { codigo:'COIL-CONC',    descripcion:'COIL CONCERTO',                          tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:21500, precioStarMedica:0      },
  { codigo:'MICRO-HEAD',   descripcion:'MICROCATETER HEADWAY',                   tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:24500, precioStarMedica:0      },
  { codigo:'LIB-VGRIP',    descripcion:'LIBERADOR V-GRIP PARA COIL',            tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:10500, precioStarMedica:0      },
  { codigo:'CANES-PEN',    descripcion:'CANESTER PENUMBRA',                      tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:6950,  precioStarMedica:0      },
  { codigo:'TUBO-ASPI',    descripcion:'TUBO DE ASPIRACIÓN PENUMBRA',           tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:6950,  precioStarMedica:0      },
  { codigo:'REC-SNARE',    descripcion:'RECUPERADOR DE FILTRO SNARE',            tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:39468, precioStarMedica:39468  },
  { codigo:'FOGARTY',      descripcion:'FOGARTY',                                tipo:'consumible',referencia:'',              lote:'',          caducidad:'',           precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'PROSTYLE',     descripcion:'PROSTYLE',                               tipo:'consumible',referencia:'12773-02',      lote:'5091141',   caducidad:'2027-08-31', precioSanAngel:0,     precioStarMedica:15500  },
  { codigo:'SET-MICRO',    descripcion:'SET MICROPUNCIÓN 5FR',                   tipo:'consumible',referencia:'MAK501-E',      lote:'I3289354',  caducidad:'2028-08-11', precioSanAngel:0,     precioStarMedica:4800   },
  { codigo:'KIT-COPILOT',  descripcion:'KIT COPILOT',                            tipo:'consumible',referencia:'1003330',       lote:'60642854',  caducidad:'2027-04-30', precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'CAT-CPIG',     descripcion:'CATETER C PIG 5FR 38X110CM MERIT',      tipo:'consumible',referencia:'7529-11',        lote:'I30848446', caducidad:'2027-11-06', precioSanAngel:0,     precioStarMedica:3190   },
  { codigo:'CAT-COBRA1',   descripcion:'CATETER COBRA 1 5FR 0.38X80CM TERUMO',  tipo:'consumible',referencia:'RF*XB45108M',   lote:'250403',    caducidad:'2028-03-31', precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'CAT-COBRA2',   descripcion:'CATETER COBRA 2 5FR 38X80CM TERUMO',    tipo:'consumible',referencia:'RF*XB55108M',   lote:'250617',    caducidad:'2028-05-31', precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'CAT-MPA1',     descripcion:'CATETER MPA 1 5FR 100CM X 0.38 MERIT',  tipo:'consumible',referencia:'7533-13',        lote:'I3436621',  caducidad:'2029-02-05', precioSanAngel:0,     precioStarMedica:1418.56},
  { codigo:'CAT-SIMM1',    descripcion:'CATETER SIMMONS 1 5FR 38X100CM TERUMO', tipo:'consumible',referencia:'RF*YA15110M',   lote:'241107',    caducidad:'2027-10-31', precioSanAngel:0,     precioStarMedica:1428.5 },
  { codigo:'CAT-SIMM2',    descripcion:'CATETER SIMMONS 2 5FR .038X100CM TERUMO',tipo:'consumible',referencia:'RF*YA25110M',  lote:'250523',    caducidad:'2028-04-30', precioSanAngel:0,     precioStarMedica:1418.5 },
  { codigo:'CAT-PIG-CORD', descripcion:'CATETER PIG 5FR CENTIMETRADO 11CM X.038 CORDIS',tipo:'consumible',referencia:'532-598B',lote:'18458478',caducidad:'2028-05-31',precioSanAngel:0,     precioStarMedica:9500   },
  { codigo:'CAT-PUERTO',   descripcion:'CATETER PUERTO POLICARBONATO 9.6FR BARD',tipo:'consumible',referencia:'0607555',      lote:'REKW2534',  caducidad:'2027-02-28', precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'GUIA-BMW',     descripcion:'GUIA BMW 0.014X300CM ABBOTT',            tipo:'consumible',referencia:'1009667',       lote:'4101571',   caducidad:'2026-09-30', precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'GUIA-CHOICE',  descripcion:'GUIA CHOICE PT 0.014X300 EXTRA SUPPORT BOSTON',tipo:'consumible',referencia:'H7491215501J1',lote:'35347675',caducidad:'2026-11-22',precioSanAngel:0, precioStarMedica:7500   },
  { codigo:'GUIA-CONECT250',descripcion:'GUIA CONECT 250T 0.018X300 MEDSTENT',  tipo:'consumible',referencia:'1012595',       lote:'9412663',   caducidad:'2027-12-31', precioSanAngel:0,     precioStarMedica:0      },
  { codigo:'GUIA-CONFLEX', descripcion:'GUIA CONECT FLEX 0.018X300 MEDSTENT',   tipo:'consumible',referencia:'1012592',       lote:'8639901',   caducidad:'2026-10-31', precioSanAngel:0,     precioStarMedica:0      },
];

async function importarDatos() {
  try {
    // Upsert: si ya existe el codigo, actualiza; si no, inserta
    let nuevos = 0, actualizados = 0;
    for (const item of catalogo) {
      const resultado = await Producto.findOneAndUpdate(
        { codigo: item.codigo },
        { $setOnInsert: item }, // solo inserta si no existe
        { upsert: true, returnDocument: 'before' }
      );
      if (!resultado) nuevos++;
      else actualizados++;
    }
    console.log(`✅ Listo: ${nuevos} nuevos, ${actualizados} ya existían (no modificados)`);
    process.exit();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}
