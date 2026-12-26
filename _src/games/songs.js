// ---- 五首小曲，都是自己写的。写法见 band.js；一格半拍，「|」隔开小节，「^」是往上滑的音 ----
const SONGS={
  // 点心滚滚：蹦蹦跳跳的木琴
  snack:{bpm:112,unit:8,swing:.22,vol:.8,form:'AABAO',lead:'marimba',lead2:'thumb',twin:'soft',mid:'pluck',at:55,bass:'0...2...',comp:['..1...1.','..2...2.'],drum:{kick:'x...x...',hat:'..x...x.',shake:'.......o'},O:{ch:'C Am F G',mel:'e5 . . c5 e5 . . .|c5 . . a4 c5 . . .|a4 . c5 . f5 . c5 .|d5 . . b4 g4 . . .'},
    A:{ch:'C Am F G C Am F+G C',mel:'e5 . g5 e5 c5 . e5 .|a5 . g5 e5 c5 . . .|f5 . a5 f5 c5 . f5 .|g5 . d5 . b4 . d5 .|e5 . g5 e5 c5 . e5 g5|a5 . c6 a5 e5 . . .|f5 a5 . f5 d5 . b4 d5|c5 . e5 . c5 . . .'},
    B:{ch:'F C G C F C Dm G',mel:'a5 a5 . f5 a5 . c6 .|g5 . . e5 g5 . . .|d5 d5 . b4 d5 . g5 .|e5 . . c5 e5 . . .|a5 a5 . f5 a5 . c6 .|g5 . e5 . c6 . g5 .|f5 . d5 f5 a5 . f5 .|g5 . . d5 g5 . b5 .'}},
  // 果汁分分瓶：慢悠悠的玻璃铃，带点水滴声
  juice:{bpm:86,unit:8,vol:.85,form:'AABAO',lead:'glass',twin:'soft',mid:'soft',at:57,pad:true,bass:'0..20...',comp:['..1..1..','..3..3..'],drum:{drop:'....x..o',shake:'o.o.o.o.'},outro:'FM7 Dm7 Gm7 C7',
    A:{ch:'FM7 Dm7 Gm7 C7 FM7 Dm7 Gm7+C7 FM7',mel:'a5 . . c6 . . a5 .|f5 . . a5 . . . .|bb5 . . a5 . g5 . f5|e5 . . g5 . . . .|a5 . . c6 . e6 . c6|d6 . . c6 . a5 . .|bb5 . g5 . e5 . g5 .|f5 . . . a5 . . .'},
    B:{ch:'BbM7 Am7 Gm7 FM7 BbM7 Am7 Gm7 C7',mel:'d6 . . bb5 . . a5 .|c6 . . a5 . . g5 .|bb5 . . g5 . . f5 .|a5 . . . . c5 f5 a5|d6 . f6 . d6 . bb5 .|c6 . e6 . c6 . a5 .|bb5 . . a5 . g5 . d5|e5 . g5 . bb5 . g5 .'}},
  // 叠叠针线盒：三拍子的八音盒
  sew:{bpm:104,unit:6,vol:.8,form:'AABAO',lead:'box',twin:'soft',mid:'soft',at:55,bass:'0.....',comp:['..1.1.','..2.2.'],drum:{tick:'x.o.o.'},O:{ch:'G Em C D',mel:'d5 . . . b4 .|b4 . . . g4 .|c5 . e5 . g5 .|f#5 . . . d5 .'},
    A:{ch:'G Em C D G Em D7 G',mel:'b5 . d6 . b5 .|g5 . . . b5 .|c6 . e6 . c6 .|a5 . . . f#5 .|b5 . d6 . g6 .|e6 . . . b5 .|a5 . c6 . f#5 .|g5 . . . . .'},
    B:{ch:'C G Am D C G Am D7',mel:'e6 . . c6 g5 c6|d6 . . b5 g5 b5|c6 . . a5 e5 a5|d6 . a5 . f#5 .|e6 . . g6 e6 c6|d6 . . . b5 .|c6 . b5 . a5 .|d6 . c6 . a5 .'}},
  // 麻将对对收：五声音阶，筝和木鱼
  tiles:{bpm:88,unit:8,vol:.5,form:'AABAO',lead:'zheng',twin:'soft',mid:'strum',at:50,down:12,bass:'0...1...',comp:['..1...2.'],drum:{wood:'x...o...'},O:{ch:'G5 E5 D5 G5',mel:'g4 b4 d5 g5 d5 b4 . .|e4 g4 b4 e5 b4 g4 . .|d4 a4 d5 e5 d5 a4 . .|g4 b4 d5 g5^ . . . .'},
    A:{ch:'G5 E5 G5 D5 G5 E5 D5 G5',mel:'d5 . g5^ . a5 g5 b5 .|a5 g5 e5 . g5 . . .|b5 . d6^ b5 a5 . g5 .|a5 . . g5 a5^ . . .|d6 . b5 . a5 g5 b5 .|e5 . g5 a5 b5^ . g5 .|a5 . g5 e5 d5 . e5 .|g5^ . . . . . . .'},
    B:{ch:'E5 G5 A5 D5 E5 G5 D5 G5',mel:'e6^ . d6 b5 e6 . . .|d6 . b5 a5 b5 . . .|a5 . b5 d6 a5 . e5 .|d5 . e5 g5 a5^ . . .|e6^ . d6 b5 g5 . b5 .|d6 . b5 a5 g5 . d5 .|a5 . b5 a5 g5 . e5 .|g5^ . . d5 g5 . . .'}},
  // 线头快跑：踮着脚跑的拨弦
  yarn:{bpm:132,unit:8,vol:.8,form:'AABAO',lead:'pizz',lead2:'marimba',twin:'soft',mid:'pluck',at:57,bass:'0.2.0.2.',comp:['.1.1.1.1','...2...2'],drum:{kick:'x...x...',hat:'..x...x.',shake:'o.o.o.oo'},outro:'Am F C G',
    A:{ch:'Am F C G Am F G C',mel:'a5 . e5 a5 . c6 b5 a5|a5 . f5 . c5 . f5 .|g5 . e5 g5 . c6 . g5|d6 . b5 . g5 . . .|c6 . a5 c6 . e6 d6 c6|a5 . c6 . f5 . a5 .|b5 . g5 b5 . d6 . b5|c6 . g5 . c6 . . .'},
    B:{ch:'F G Em Am F G C G',mel:'f5 a5 c6 a5 f5 a5 c6 a5|g5 b5 d6 b5 g5 b5 d6 b5|e5 g5 b5 g5 e6 . b5 .|c6 . a5 . e5 . . .|f5 a5 c6 a5 f6 . c6 .|d6 . b5 d6 g5 . b5 .|c6 . e6 . g5 . c6 .|d6 . b5 . g5 . b5 .'}}
};
