/** Every drawing: a pose, an expression and a prop. */
import { C, W, box, arc, ring } from "./brush.mjs"
import { boozle, sideHead, hand, HANDS } from "./boozle.mjs"
import { block, write, star, heart, octagon } from "./props.mjs"

export const drawings = {
  wave(d) {
    boozle(d, {
      x: -75, s: 0.97, tilt: -4,
      face: { mouth: "open" },
      arms: ["hold", { path: [[640, 590, 74], [800, 620, 66], [880, 500, 54], [893, 420, 46]], hand: { kind: "open", r: 14, s: 1.3 } }],
    })
    d.line("938,238 966,276 976,322").line("716,262 706,298 710,338")
  },

  blocks(d) {
    block(d, 610, 850, 340, 130, C.purple, { bar: 0.7, tab: false })
    block(d, 610, 710, 300, 130, C.pink, { bar: 0.6 })
    block(d, 610, 570, 340, 130, C.blue, { bar: 0.75 })
    boozle(d, {
      x: -190, s: 0.84,
      face: { mouth: "smile", dx: 14, dy: 4 },
      arms: ["hold", { path: [[640, 600, 74], [775, 670, 64], [852, 560, 52], [860, 462, 46]], hand: { r: 20, y: 482, x: 866 } }],
      hands: [{ x: 373, y: 742 }],
    })
    d.at({ r: -9, ox: 760, oy: 470 }, () => block(d, 590, 390, 300, 130, C.yellow, { bar: 0.65 }))
    hand(d, { x: 612, y: 500, r: 30, s: 0.9 })
  },

  print(d) {
    boozle(d, {
      face: { mouth: "line", dy: -14 },
      prop: () => {
        d.shape("262,585! 420,582! 470,515! 520,580! 740,576! 765,600 766,850! 742,872 266,878! 242,855 240,608!", C.cream)
        write(d, "Hi!", 390, 655, 145, { w: 30, gap: 0.42 })
      },
      hands: [{ x: 246, y: 745 }, { x: 762, y: 738, flip: true }],
    })
  },

  order(d) {
    d.shape(box(560, 130, 390, 700, 26), C.cream)
    ;[["1", C.yellow, 215], ["2", C.pink, 430], ["3", C.purple, 645]].forEach(([k, col, y]) => {
      d.ellipse(655, y + 40, 52, 52, col)
      write(d, k, 636, y + 8, 64, { w: 17 })
      d.line([[750, y + 26], [885, y + 24]]).line([[750, y + 62], [840, y + 60]])
    })
    d.at({ x: -210, y: -10, s: 0.86, ox: 500, oy: 1000 }, () => {
      d.at({ flip: true }, () => {
        d.fill("290,780! 235,840 190,920 165,1030! 810,1030! 770,890 715,820!", C.hoodie)
        d.line("290,795 235,840 190,920 165,1030").line("715,828 770,890 812,1030")
        sideHead(d, {})
      })
    })
    d.open("250,900 330,860 430,860 520,800! 580,872! 500,950 400,1000 250,1010!", "330,872 430,860 522,800! 580,872! 500,950 420,990", C.hoodie)
    hand(d, { x: 592, y: 800, r: 48, kind: "point" })
  },

  bug(d) {
    boozle(d, {
      x: -10, y: 0, s: 0.92,
      face: { mouth: "smile", dy: 6 },
      arms: [{ path: [[360, 600, 76], [262, 700, 66], [250, 800, 56], [268, 890, 46]] }, { path: [[640, 600, 76], [765, 690, 68], [790, 600, 56], [775, 548, 46]] }],
      hands: [{ x: 274, y: 912, r: 170 }],
      prop: () => {
        d.fill("690,535! 760,520! 765,600! 700,600!", C.hoodie)
        d.tube("690,425 745,500 790,565", C.yellow, 30)
        d.ellipse(600, 318, 128, 128, "#D9F6FF", 30)
        d.ellipse(596, 330, 74, 76, C.ink)
        d.glint(596, 330, [[-52, -14], [-40, -37], [-25, -49], [-8, -52]], 18)
        hand(d, { x: 768, y: 520, r: -30, flip: true })
      },
    })
    // the bug
    d.at({ s: 0.82, x: 40, y: -12, ox: 470, oy: 1000 }, () => {
      d.line("330,850 280,820 262,840").line("322,900 268,905 250,930").line("345,950 300,975 296,1000")
      d.line("610,850 660,820 680,840").line("620,900 674,905 692,930").line("596,950 640,975 646,1000")
      d.shape("470,740 560,765 620,840 622,920 570,975 470,990 370,975 318,920 322,840 380,765", C.pink)
      d.line("430,775 412,722 384,712").line("510,775 528,722 556,714").dot(384, 712, 32).dot(558, 714, 32)
      d.ellipse(400, 850, 26, 28, C.ink).ellipse(540, 850, 26, 28, C.ink)
      d.glint(400, 850, [[-20, -8], [-8, -22]], 11)
      d.glint(540, 850, [[-20, -8], [-8, -22]], 11)
      d.line("440,900 470,918 500,900", W * 0.85)
    })
  },

  box(d) {
    boozle(d, {
      y: -200, s: 0.8, end: 960,
      face: { mouth: "smile", dy: 16 },
      hands: [],
    })
    d.shape("250,690! 750,690! 700,740! 300,740!", "#8A5A00")
    d.at({ r: -7, ox: 500, oy: 610 }, () => {
      d.shape(box(395, 500, 210, 230, 24), C.cream)
      write(d, "7", 460, 552, 118, { w: 30 })
    })
    hand(d, { x: 398, y: 610, s: 0.95 })
    hand(d, { x: 606, y: 588, s: 0.95, flip: true })
    d.shape("250,700! 750,700! 738,975! 262,975!", C.yellow)
    d.shape("250,700! 160,765! 172,812 262,752!", C.yellow).shape("750,700! 842,765! 830,812 738,752!", C.yellow)
    d.at({ r: -2, ox: 500, oy: 850 }, () => {
      d.shape(box(296, 780, 408, 142, 16), C.cream)
      write(d, "score", 326, 794, 86, { w: 20, gap: 0.16 })
    })
  },

  counter(d) {
    boozle(d, {
      face: { mouth: "smile", dy: -14 },
      prop: () => {
        d.shape(box(236, 560, 540, 330, 34), C.purple)
        d.shape(box(282, 604, 448, 242, 12), C.cream)
        const row = (y, xs, col) => {
          d.line([[284, y], [728, y - 2]], W * 0.7)
          xs.forEach(x => d.ellipse(x, y, 24, 28, col, W * 0.9))
        }
        row(648, [318, 368, 418, 692], C.yellow)
        row(726, [318, 368, 642, 692], C.pink)
        row(802, [318, 592, 642, 692], C.hoodie)
      },
      hands: [{ x: 246, y: 742 }, { x: 768, y: 735, flip: true }],
    })
  },

  mailbox(d) {
    d.shape("745,690! 815,690! 818,1012! 742,1012!", "#C98A3A")
    d.shape("590,690! 590,520 625,440 700,410 860,410 925,440 958,520 958,690!", C.yellow)
    d.shape("590,690! 590,520 625,440 690,412 755,440 790,520 790,690!", C.purple)
    d.line("900,520 900,360", W * 1.2).shape("900,350! 965,352! 965,410! 900,410!", C.pink)
    d.line("640,560 740,558", 40)
    boozle(d, {
      x: -215, s: 0.82,
      face: { mouth: "smile", dx: 12, dy: 6 },
      arms: ["hold", { path: [[640, 600, 74], [775, 725, 66], [825, 650, 54], [822, 570, 46]] }],
      hands: [{ x: 373, y: 742 }],
      prop: () => {},
    })
    d.at({ r: -10, x: 34, ox: 600, oy: 590 }, () => {
      d.shape("500,500! 690,500! 690,625! 500,625!", C.cream).line("506,508 594,575 684,508", W * 0.8)
    })
    hand(d, { x: 548, y: 612, r: 12, s: 0.95 })
  },

  types(d) {
    boozle(d, {
      y: -190, s: 0.8, end: 960,
      face: { mouth: "line", dx: 0, dy: 8 },
      arms: [
        { path: [[360, 600, 74], [210, 660, 62], [140, 570, 52], [126, 520, 46]], hand: { r: -10, flip: true } },
        { path: [[640, 600, 74], [790, 660, 62], [860, 570, 52], [874, 520, 46]], hand: { r: 10, flip: false } },
      ],
      prop: () => {
        d.shape("100,310! 190,470! 20,470!", C.yellow)
        d.ellipse(890, 385, 85, 85, C.pink)
      },
    })
    d.shape(box(180, 700, 640, 285, 30), C.purple)
    d.shape("310,770! 380,900! 240,900!", C.ink)
    d.shape(box(440, 778, 120, 120, 8), C.ink)
    d.ellipse(690, 838, 58, 58, C.ink)
  },

  quiz(d) {
    boozle(d, {
      x: -120, s: 0.94, tilt: -5,
      face: { mouth: "smirk", dx: 12, dy: -14, brows: "up" },
      arms: ["hold", { path: [[655, 590, 74], [768, 740, 68], [690, 745, 58], [625, 655, 46]], hand: { x: 604, y: 612, r: -20, flip: true } }],
    })
    write(d, "?", 755, 110, 260, { fill: C.yellow, inner: 40 })
    write(d, "?", 860, 470, 130, { fill: C.purple, inner: 22, r: 14 })
  },

  tape(d) {
    boozle(d, {
      face: { mouth: "smile", dy: -12 },
      prop: () => {
        d.at({ r: -3, ox: 380, oy: 720 }, () => d.shape(box(232, 590, 274, 260, 26), C.purple))
        d.at({ r: 3, ox: 640, oy: 720 }, () => d.shape(box(512, 590, 274, 260, 26), C.yellow))
        write(d, "H", 296, 650, 125, { w: 30 })
        write(d, "i", 680, 652, 125, { w: 30 })
        d.at({ r: -8, ox: 510, oy: 720 }, () => {
          d.shape("424,672! 608,672! 594,690! 610,708! 594,726! 610,744! 594,760! 608,776! 424,776! 438,758! 422,742! 438,724! 422,708! 438,690!", C.lilac)
        })
      },
      hands: [{ x: 240, y: 742 }, { x: 780, y: 735, flip: true }],
    })
  },

  crossroads(d) {
    d.shape("772,90! 826,90! 832,1030! 766,1030!", "#C98A3A")
    d.shape("660,140! 900,136! 970,205! 900,272! 660,270!", C.yellow)
    d.shape("940,330! 710,326! 635,395! 710,462! 940,460!", C.purple)
    boozle(d, {
      x: -148, s: 0.78,
      face: { mouth: "wavy", dx: 14, dy: -10, brows: "up" },
      arms: [
        { path: [[360, 600, 76], [225, 720, 66], [175, 660, 54], [155, 605, 46]], hand: { kind: "open", r: -28, s: 1.25 } },
        { path: [[640, 600, 76], [780, 720, 66], [830, 660, 54], [850, 605, 46]], hand: { kind: "open", r: 28, s: 1.25 } },
      ],
    })
  },

  scale(d) {
    const pan = (x, y, col) => {
      d.line([[x, y], [x - 105, y + 245]], W * 0.8).line([[x, y], [x + 105, y + 245]], W * 0.8)
      d.shape([[x - 125, y + 245, 1], [x + 125, y + 245, 1], [x + 95, y + 290], [x, y + 311], [x - 95, y + 290]], col)
    }
    pan(150, 650, C.yellow)
    pan(850, 500, C.yellow)
    d.shape(box(72, 757, 156, 134, 18), C.purple)
    star(d, 850, 680, 58, C.pink)
    boozle(d, {
      s: 0.82, r: 0, tilt: -5,
      face: { mouth: "smirk", dx: -8 },
      arms: [
        { path: [[360, 590, 74], [210, 610, 62], [120, 590, 46]], hand: { r: 0, flip: true, x: 84, y: 580 } },
        { path: [[640, 590, 74], [790, 540, 62], [885, 450, 46]], hand: { r: 10, flip: false, x: 912, y: 420 } },
      ],
    })
  },

  umbrella(d) {
    d.tube("768,300 772,860 790,905 830,905 846,868", C.purple, 14, 16)
    const drop = (x, y) => d.shape([[x, y - 42, 1], [x + 26, y + 6], [x, y + 30], [x - 26, y + 6]], C.blue, W * 0.85)
    d.shape("90,360! 130,210 260,90 500,45 740,90 870,210 910,360! 830,318 750,360! 670,318 590,360! 500,318 410,360! 330,318 250,360! 170,318", C.yellow)
    d.shape("410,360! 410,220 440,110 500,45! 560,110 590,220 590,360! 500,318", C.purple)
    d.line("500,42 500,18", 26)
    d.line("250,360 262,220 330,120").line("750,360 738,220 670,120")
    boozle(d, {
      s: 0.68, x: -20,
      face: { mouth: "smile" },
      arms: ["hold", { path: [[640, 600, 80], [800, 720, 68], [890, 670, 48]], hand: { x: 922, y: 650, r: 30, flip: false } }],
    })
    ;[[70, 480], [150, 640], [60, 800], [930, 470], [880, 660], [950, 830], [175, 900]].forEach(([x, y]) => drop(x, y))
  },

  loop(d) {
    d.line("500,480 250,985", 62).line("500,480 750,985", 62)
    d.line("500,480 250,985", 24, C.lilac).line("500,480 750,985", 24, C.lilac)
    d.line("180,985 820,985", 40)
    d.ellipse(500, 455, 425, 425, C.yellow)
    d.ellipse(500, 455, 372, 372, C.cream)
    for (let a = 10; a < 360; a += 30) {
      const p = r => [500 + r * Math.cos((a * Math.PI) / 180), 455 + r * Math.sin((a * Math.PI) / 180)]
      d.line([p(378), p(420)], W * 0.8)
    }
    d.weight = 0.88
    runner(d)
    d.weight = 1
    d.line("190,420 260,418").line("180,500 230,500").line("205,580 262,576")
  },

  list(d) {
    boozle(d, {
      x: -80, s: 0.95,
      face: { mouth: "o", dy: 14 },
      prop: () => {
        d.shape("346,560! 690,556! 694,840 716,880 770,900 900,902! 960,906 984,936 972,974 930,984! 480,984! 400,970 362,915 348,840!", C.cream)
        const row = (y, col, k) => {
          d.shape(box(424, y, 50, 50, 8), col, W * 0.8)
          d.line([[518, y + 28], [k, y + 26]], W * 0.9)
        }
        row(598, C.yellow, 626)
        row(682, C.pink, 596)
        row(766, C.purple, 632)
        row(842, C.hoodie, 610)
        d.line("520,930 690,942 850,944", W * 0.9)
        d.line("930,984 896,974 890,942 918,924 944,940 930,958", W * 0.8)
      },
      hands: [{ x: 348, y: 690 }, { x: 692, y: 685, flip: true }],
    })
  },

  rocket(d) {
    d.shape("400,770! 370,850 420,900 440,860 500,985 560,860 585,900 632,850 600,770!", C.yellow)
    d.shape("455,770! 450,840 500,900 552,840 545,770!", C.pink)
    d.shape("270,560! 170,650 130,800! 235,770 320,760!", C.yellow).shape("730,560! 830,650 870,800! 765,770 680,760!", C.yellow)
    d.shape("500,18 610,90 700,220 745,400 740,600 690,780! 310,780! 260,600 255,400 300,220 390,90", C.purple)
    d.shape("500,18 590,72 655,150! 500,185 345,150! 410,72", C.yellow)
    d.ellipse(500, 455, 192, 192, C.cream, 30)
    d.weight = 0.8
    d.fill(arc(500, 455, 188, 188, 25, 155, 12), C.hoodie)
    d.at({ s: 0.54, x: 2, y: 150, ox: 500, oy: 330 }, () => miniHead(d))
    d.weight = 1
    d.ink(d.d(ring(500, 455, 192, 192), true), 30)
    d.line("420,722 580,720")
    write(d, "3", 40, 60, 160, { w: 32 })
    write(d, "2", 70, 285, 130, { w: 30 })
    write(d, "1", 95, 475, 100, { w: 27 })
    star(d, 885, 130, 52, C.yellow, 10)
    star(d, 835, 340, 36, C.pink, -8)
    star(d, 930, 520, 42, C.purple, 14)
  },

  stop(d) {
    d.tube("770,470 770,760", C.cream, 26)
    d.shape(octagon(770, 300, 205), "#E8405A")
    d.line([...octagon(770, 300, 150), octagon(770, 300, 150)[0]], W * 0.8, C.cream)
    d.at({ x: 762, y: 312, s: 1.55, ox: 0, oy: 0 }, () => d.fill(HANDS.open, C.cream))
    d.line("725,240 730,280", W * 0.7, "#E8405A").line("781,228 778,272", W * 0.7, "#E8405A")
    boozle(d, {
      x: -190, s: 0.86,
      face: { mouth: "line" },
      arms: [
        { path: [[350, 600, 76], [240, 720, 70], [300, 775, 60], [372, 745, 48]], hand: { x: 412, y: 700, kind: "open", r: 0, s: 1.4 } },
        { path: [[640, 600, 76], [810, 770, 66], [985, 705, 46]], hand: { x: 1022, y: 690, r: 25, s: 1.15, flip: false } },
      ],
    })
  },

  toolbox(d) {
    boozle(d, {
      y: -10, s: 0.96,
      face: { mouth: "smile", dy: -12 },
      prop: () => {
        // screwdriver, hammer, spanner
        d.tube("400,720 385,640", C.cream, 14).tube("384,630 370,560", C.pink, 40)
        d.tube("510,740 510,600", "#C98A3A", 24).shape("430,545! 560,540! 595,575 560,612! 430,612!", C.lilac)
        d.tube("640,740 662,640", C.cream, 26)
        d.shape("640,650 625,600 648,560! 668,600! 698,596! 706,555! 738,592 724,646 684,668", C.cream)
        d.shape(box(236, 700, 540, 230, 24), C.yellow).line("240,775 772,772")
        d.shape(box(462, 742, 90, 76, 12), C.purple)
      },
      hands: [{ x: 246, y: 800 }, { x: 768, y: 795, flip: true }],
    })
  },

  machine(d) {
    boozle(d, {
      y: -240, s: 0.76, x: 20,
      face: { mouth: "open", dy: 6 },
      arms: ["hold", { path: [[640, 600, 78], [830, 620, 70], [885, 735, 58], [792, 778, 46]] }],
      hands: [],
    })
    d.ellipse(195, 372, 62, 62, C.yellow)
    d.line("90,330 104,372").line("300,330 288,372")
    d.shape("80,480! 310,480! 245,585! 245,660! 145,660! 145,585!", C.lilac)
    d.shape(box(90, 640, 690, 330, 36), C.purple)
    d.shape("780,700! 890,700! 934,730 940,810! 862,810! 860,780 780,780!", C.lilac)
    star(d, 902, 905, 66, C.yellow)
    d.ellipse(230, 800, 72, 72, C.cream).line("230,800 268,760")
    d.shape(box(360, 730, 230, 90, 14), C.ink)
    d.line("385,775 420,775 440,748 468,802 490,775 565,775", 16, C.face)
    d.dot(390, 885, 52).dot(390, 885, 28, C.pink).dot(475, 885, 52).dot(475, 885, 28, C.yellow).dot(560, 885, 52).dot(560, 885, 28, C.hoodie)
    // lever
    d.tube("680,740 690,560", C.cream, 20)
    d.ellipse(692, 500, 42, 42, C.pink)
    hand(d, { x: 712, y: 590, flip: true, r: 8 })
  },

  melting(d) {
    boozle(d, {
      s: 0.92, y: -55,
      face: { mouth: "o", dy: 4, brows: "up" },
      prop: () => {
        d.shape(
          "286,580! 336,580! 346,602! 392,602! 402,580! 700,576! 722,594 724,700 718,776 700,800 680,776 672,738 650,742 640,820 616,850 594,820 588,750 560,738 540,760 530,796 510,808 492,786 484,744 452,740 440,790 434,858 410,880 388,856 382,776 366,744 344,756 330,800 312,810 296,790 288,720",
          C.yellow
        )
        d.line("345,664 560,660", 22, C.cream)
      },
      hands: [{ x: 292, y: 690 }, { x: 718, y: 684, flip: true }],
    })
    write(d, "{", 368, 872, 96, { fill: C.yellow, inner: 16 })
    write(d, ";", 484, 868, 84, { fill: C.yellow, inner: 16 })
    write(d, "}", 582, 872, 96, { fill: C.yellow, inner: 16 })
  },

  laptop(d) {
    boozle(d, { y: -92, s: 0.92, end: 960, face: { mouth: "smile", dy: 14 }, hands: [] })
    d.shape("215,610! 785,606! 806,630 830,900! 170,900! 196,632", C.purple)
    write(d, "<", 370, 700, 110, { fill: C.yellow, inner: 20 })
    write(d, "/", 470, 700, 110, { fill: C.yellow, inner: 20 })
    write(d, ">", 570, 700, 110, { fill: C.yellow, inner: 20 })
    d.shape("120,900! 880,900! 900,935 870,972! 130,972! 100,935", C.lilac)
    hand(d, { x: 170, y: 885, s: 1.05 })
    hand(d, { x: 832, y: 885, s: 1.05, flip: true })
  },

  postcard(d) {
    boozle(d, {
      face: { mouth: "smile", dy: -14 },
      prop: () => {
        d.at({ r: -3, ox: 505, oy: 720 }, () => {
          d.shape(box(228, 575, 556, 300, 14), C.cream)
          d.line("505,615 505,835", W * 0.8)
          d.shape(box(662, 608, 84, 96, 4), C.purple, W * 0.8)
          d.line("550,745 740,745", W * 0.8).line("550,800 700,800", W * 0.8)
          heart(d, 385, 725, 1.7, C.pink)
        })
      },
      hands: [{ x: 238, y: 760 }, { x: 774, y: 735, flip: true }],
    })
  },

  celebrate(d) {
    boozle(d, {
      s: 0.8,
      face: { mouth: "open", dy: -4 },
      arms: [
        { path: [[360, 600, 76], [200, 580, 66], [125, 430, 54], [108, 360, 46]], hand: { kind: "open", r: -12, s: 1.3 } },
        { path: [[640, 600, 76], [800, 580, 66], [875, 430, 54], [892, 360, 46]], hand: { kind: "open", r: 12, s: 1.3 } },
      ],
    })
    const bit = (x, y, r, col) => d.at({ x, y, r, ox: 0, oy: 0 }, () => d.shape("-32,-19! 32,-19! 32,19! -32,19!", col, W * 0.85))
    bit(70, 90, 30, C.yellow); bit(230, 60, -20, C.purple); bit(370, 75, 50, C.pink); bit(600, 60, 15, C.yellow)
    bit(790, 80, -35, C.blue); bit(930, 120, 20, C.pink); bit(60, 640, 60, C.blue); bit(940, 640, -30, C.purple)
    bit(110, 860, -20, C.pink); bit(890, 850, 35, C.yellow)
    d.tube("150,210 175,180 200,215 225,185 250,215", C.pink, 14, 14).tube("740,215 765,180 790,215 815,180 840,205", C.yellow, 14, 14)
    star(d, 505, 165, 58, C.yellow, 8)
  },

  sleepy(d) {
    boozle(d, {
      x: -60, s: 0.95, tilt: -9,
      face: { eyes: "closed", mouth: "o" },
      prop: () => {
        d.shape("250,600! 330,625 510,612 690,625 770,595! 752,700 754,790 774,885! 690,862 510,872 330,862 246,888! 266,790 264,700", C.purple)
        star(d, 510, 745, 62, C.yellow, 6)
      },
      hands: [{ x: 268, y: 745 }, { x: 750, y: 738, flip: true }],
    })
    write(d, "z", 700, 250, 110, { w: 24 })
    write(d, "z", 780, 100, 150, { w: 28 })
    write(d, "z", 880, -40, 170, { w: 30 })
  },

  empty(d) {
    boozle(d, { s: 1.38, y: 780, body: false, arms: ["none", "none"], hands: [], face: { mouth: "none", dy: -6 } })
    ;[96, 904].forEach(x => {
      d.shape([[x - 74, 1030, 1], [x - 72, 930], [x - 50, 894], [x - 25, 916, 1], [x - 18, 890], [x + 4, 880], [x + 25, 914, 1], [x + 34, 896], [x + 56, 898], [x + 74, 934], [x + 74, 1030, 1]], C.face)
      d.line([[x - 25, 916], [x - 24, 960]], W * 0.8).line([[x + 25, 914], [x + 25, 958]], W * 0.8)
    })
  },
}

/** The whole of Boozle, small and seen from the side, running to the right. */
function runner(d) {
  d.at({ s: 0.6, x: 12, y: -104, ox: 500, oy: 500, flip: true }, () => {
    // far arm and leg
    d.open("430,860 330,850 260,800! 220,870! 320,950 430,960!", "430,860 330,850 260,800! 220,870! 320,950 430,960", C.hoodie)
    hand(d, { x: 214, y: 812, r: -50 })
    d.shape("430,1040 340,1080 300,1170! 370,1210! 430,1140 520,1120!", C.hoodie)
    d.shape("310,1160 250,1150 210,1190 240,1225 360,1222!", C.purple)
    // near leg kicks back
    d.shape("560,1040 640,1130 760,1110! 770,1190! 620,1220 500,1120!", C.hoodie)
    d.shape("755,1100 800,1050 850,1070 840,1150 775,1210!", C.purple)
    d.shape("360,790 340,900 370,1050 470,1110 590,1090 650,1000 655,880 620,790", C.hoodie)
    sideHead(d, { mouth: "open" })
    d.open("540,850! 660,880 740,930 830,860! 885,930! 760,1035 640,1000 510,950!", "560,850 660,880 740,930 830,860! 885,930! 760,1035 640,1000 530,945", C.hoodie)
    hand(d, { x: 880, y: 868, r: 50 })
  })
}

function miniHead(d) {
  boozle(d, { body: false, arms: ["none", "none"], hands: [], face: { mouth: "open" } })
}
