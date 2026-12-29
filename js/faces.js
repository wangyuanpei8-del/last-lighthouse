// 已烘焙的人形伙伴。按导出器 human.parts 的材质顺序识别面部，
// 只在解码时处理一次。三个细节等级共享顶点、骨骼权重和索引。
const sat = x => Math.max(0, Math.min(1, x));
const bell = (x, y) => Math.exp(-x*x - y*y);
export function refineFace(key, bytes, scale) {
  if (!/^[hw][0-4]$/.test(key)) return;
  const witch = key[0] === 'w', era = Number(key[1]);
  const parts = [117, 107, 31, 20, 26, 153, witch ? 61 : 128, 178, 204];
  if (!witch) parts.push(178);
  const end = [];
  let offset = 0;
  for (const rough of parts) {
    if (bytes[offset + 17] !== rough) return; // 其它版本的模型保持原样
    while (bytes[offset + 17] === rough) offset += 24;
    end.push(offset);
  }
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const unit = .00112, step = scale / 32767;
  const brow = witch ? [[65,41,36],[102,54,34],[73,37,42],[48,70,73],[107,92,101]][era]
                     : era === 4 ? [103,86,73] : [77,50,35];
  for (let i = 0, part = 0; i < offset; i += 24) {
    if (i === end[part]) part++;
    const x = data.getInt16(i,true)*step/unit, y = (data.getInt16(i+2,true)*step-1.665)/unit;
    const z = (data.getInt16(i+4,true)*step-.035)/unit, a = Math.abs(x);
    const tint = (rgb, k) => {
      for (let c = 0; c < 3; c++) bytes[i+12+c] = Math.round(bytes[i+12+c]*(1-k) + rgb[c]*k);
    };
    // 下颌稍宽，收短下庭与鼻尖，补起眼下、颊侧。不移动发际线和颈根。
    const front = sat((z-10)/45), jaw = sat((25-y)/80)*front;
    const cheek = bell((a-42)/23, (y+38)/33)*front;
    const eye = bell((a-31)/23, (y-9)/19)*front;
    let X = x*(1+jaw*(witch ? .095 : .085)), Y = y+sat((35-y)/145)*front*(witch ? 14 : 11);
    let Z = z - Math.max(0,z-94)*.49*bell(0,(y+24)/38) + cheek*6 + eye*2;
    if (part <= 5) {
      Y -= eye*(3 + (y-9)*.14);
      if (part <= 1) {
        tint(witch ? [224,164,137] : [197,134,96], witch ? .39 : .21);
        tint(witch ? [214,108,98] : [187,92,65], .27*cheek);
        bytes[i+15] += (255-bytes[i+15])*(.18+.42*eye);
        bytes[i+17] = 150;
        // 柔化眼窝和鼻翼的硬阴影，保留鼻梁和颧骨的轮廓。
        const k = part === 1 ? .53 : front*sat((75-a)/28)*(.22+.3*eye+.18*cheek);
        const nx = data.getInt8(i+8)*(1-k), ny = data.getInt8(i+9)*(1-k);
        const nz = data.getInt8(i+10)*(1-k)+127*k, f = 127/(Math.hypot(nx,ny,nz)||1);
        [nx,ny,nz].forEach((n,j) => data.setInt8(i+8+j,Math.round(n*f)));
      } else if (part === 2) tint([214,197,184],.8);
      else if (part === 3) tint([35,30,31],.28);
      else if (part === 5) tint(brow,.42);
    } else if (part <= 7) {
      Y = (witch ? -54 : -55) + (y+66)*.66 + (a/23)**2*.65;
      X *= witch ? 1.03 : .98;
      Z -= Math.max(0,z-91)*.34 + (a/24)**2*2;
      tint(part === 7 ? [111,54,49] : witch ? [174,82,77] : [157,88,67], .86);
      bytes[i+17] = 134;
    } else if (part === 8) {
      Y = (witch ? 28 : 26) + (y-34)*.55 + (a-28)*.025;
      X = x*.95+Math.sign(x)*2;
      Z -= Math.max(0,z-88)*.36;
      tint(brow,.84);
    } else {
      Y += 2;
      tint(brow,.25);
    }
    data.setInt16(i,Math.round(X*unit/step),true);
    data.setInt16(i+2,Math.round((Y*unit+1.665)/step),true);
    data.setInt16(i+4,Math.round((Z*unit+.035)/step),true);
  }
}
