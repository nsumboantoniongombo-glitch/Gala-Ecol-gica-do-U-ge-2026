/* Relatórios: PDF (jsPDF + autoTable) e CSV. Votos do público e votos importados aparecem sempre separados. */
(function (w) {
  const fmt = n => n.toFixed(1).replace(".", ",") + "%", VERDE = [23, 80, 46];
  const rot = c => c.tipo === "mun" ? "Município" : "Escola";
  function build(ids, JsPDF) {
    const CATS = Store.CATS.filter(c => ids.includes(c.id)), doc = new JsPDF({ unit: "mm", format: "a4" }), W = 210, d = Store.dados(), ext = Store.totalExtra();
    const cab = () => { doc.setFillColor(...VERDE); doc.rect(0, 0, W, 24, "F"); doc.setTextColor(255); doc.setFont("times", "bold"); doc.setFontSize(16); doc.text("II Gala Ecológica da Província do Uíge", 14, 11); doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.text("Relatório da votação pública  |  Província do Uíge", 14, 18); doc.setTextColor(30); };
    cab(); let y = 33;
    doc.setFontSize(9.5); doc.text("Emitido em " + new Date().toLocaleString("pt-PT") + "   |   Respostas do público: " + d.total + "   |   Votos importados (presenciais): " + ext, 14, y); y += 8;
    doc.setFont("times", "bold"); doc.setFontSize(13); doc.setTextColor(...VERDE); doc.text("Resumo dos vencedores", 14, y);
    doc.autoTable({ startY: y + 3, head: [["Votação", "Classe", "Vencedor(a)", "Votos", "%"]],
      body: CATS.map(c => { const t = Store.tally(c.id); return [c.nome, c.classe || "Geral", Store.vencedor(t), t[0] ? t[0].votos : 0, t[0] ? fmt(t[0].pct) : "-"]; }),
      headStyles: { fillColor: VERDE }, styles: { fontSize: 8.5, cellPadding: 1.5 }, margin: { left: 14, right: 14, top: 30 }, didDrawPage: () => cab() });
    Store.GRUPOS.forEach(g => {
      const cs = CATS.filter(c => c.grupo === g.id); if (!cs.length) return;
      doc.addPage(); cab(); y = 33;
      doc.setFont("times", "bold"); doc.setFontSize(15); doc.setTextColor(...VERDE); doc.text(g.nome, 14, y);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(90); doc.text(doc.splitTextToSize(g.desc, 180), 14, y + 5.5); y += 10 + (g.desc.length > 95 ? 4 : 0); doc.setTextColor(30);
      cs.forEach(c => {
        const t = Store.tally(c.id), mx = t.length ? t[0].pct : 0;
        if (y + 16 + t.length * 6.4 > 280) { doc.addPage(); cab(); y = 33; }
        doc.setFont("times", "bold"); doc.setFontSize(11.5); doc.setTextColor(...VERDE); doc.text(c.nome, 14, y);
        doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(30); doc.text(rot(c) + " vencedor(a): " + Store.vencedor(t) + "   |   Província: Uíge", 14, y + 5);
        doc.autoTable({ startY: y + 8, head: [["#", rot(c), "Público", "Import.", "Total", "%", "Nível de votação"]],
          body: t.map(i => [i.rk, i.nome, i.publico, i.extra, i.votos, fmt(i.pct), ""]),
          headStyles: { fillColor: VERDE }, styles: { fontSize: 8, cellPadding: 1.3, minCellHeight: 6 }, margin: { left: 14, right: 14, top: 30 },
          columnStyles: { 0: { cellWidth: 8 }, 2: { cellWidth: 15, halign: "right" }, 3: { cellWidth: 14, halign: "right" }, 4: { cellWidth: 14, halign: "right" }, 5: { cellWidth: 15, halign: "right" }, 6: { cellWidth: 38 } },
          didParseCell: x => { if (x.section === "body" && x.row.index === 0 && t[0] && t[0].votos) x.cell.styles.fontStyle = "bold"; },
          didDrawCell: x => { if (x.section === "body" && x.column.index === 6 && mx > 0) { const i = t[x.row.index], bx = x.cell.x + 1, by = x.cell.y + 1.4, bw = x.cell.width - 2, bh = x.cell.height - 2.8;
            doc.setFillColor(232, 234, 223); doc.rect(bx, by, bw, bh, "F"); doc.setFillColor(...(x.row.index === 0 ? [168, 134, 58] : [31, 107, 61])); doc.rect(bx, by, bw * (i.pct / mx), bh, "F"); } },
          didDrawPage: () => cab() });
        y = doc.lastAutoTable.finalY + 9;
      });
    });
    doc.setPage(doc.getNumberOfPages()); doc.setFontSize(8); doc.setTextColor(120);
    doc.text("Barras proporcionais ao mais votado de cada votação. 'Import.' = votos presenciais/importados registados pelo administrador.", 14, 287);
    const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text("Página " + i + " de " + n, W - 14, 291, { align: "right" }); }
    return doc;
  }
  function baixar(nome, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  const stamp = () => new Date().toISOString().slice(0, 10), nome = ids => "gala-ecologica-uige-" + (ids.length > 1 ? "completo" : ids[0]) + "-" + stamp();
  w.Report = {
    build,
    pdf(ids) {
      try { if (!w.jspdf || !w.jspdf.jsPDF) throw new Error("biblioteca PDF não carregada");
        baixar(nome(ids) + ".pdf", build(ids, w.jspdf.jsPDF).output("blob"));
      } catch (e) { alert("Não foi possível gerar o PDF: " + e.message); }
    },
    csv(ids) {
      const L = ["Votação;Classe;Tipo;Posição;Entidade;Votos do público;Votos importados;Total;Percentagem;Província"];
      Store.CATS.filter(c => ids.includes(c.id)).forEach(c => Store.tally(c.id).forEach(i => L.push([c.nome, c.classe || "Geral", rot(c), i.rk, i.nome, i.publico, i.extra, i.votos, i.pct.toFixed(2).replace(".", ","), "Uíge"].map(v => '"' + v + '"').join(";"))));
      baixar(nome(ids) + ".csv", new Blob(["\ufeff" + L.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
