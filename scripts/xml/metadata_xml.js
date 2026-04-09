window.processarXMLMetadados = function(xmlText) {
    let tabelasLidas = 0;
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, "text/xml");

    const instances = xml.getElementsByTagName("instance");
    for (let j = 0; j < instances.length; j++) {
        const inst = instances[j];
        const tableName = inst.getAttribute("name");
        const description = inst.getElementsByTagName("instanceDescription")[0]?.textContent || "";
        
        const fieldsNodes = Array.from(inst.querySelectorAll("fields > field")).filter(f => f.hasAttribute("name"));
        const campos = fieldsNodes.map(f => {
            const fName = f.getAttribute("name");
            return {
                name: fName,
                type: f.getAttribute("dataType"),
                size: f.getAttribute("size"), // 🟢 Agora pegando o tamanho do campo
                description: f.getElementsByTagName("description")[0]?.textContent || fName,
                isPk: inst.querySelector(`primaryKey > ${fName}`) !== null,
                options: Array.from(f.querySelectorAll("options > option")).map(opt => ({
                    value: opt.getAttribute("value"),
                    label: opt.textContent
                }))
            };
        });

        const relacoes = Array.from(inst.querySelectorAll("relationShip > relation")).map(r => ({
            table: r.querySelector("targetInfo")?.getAttribute("tableName"),
            mapping: Array.from(r.querySelectorAll("fields > field")).map(fmap => ({
                local: fmap.getAttribute("localName"),
                target: fmap.getAttribute("targetName")
            }))
        })).filter(r => r.table);

        metadadosSankhya.set(tableName, { name: tableName, description, fields: campos, relations: relacoes });
        tabelasLidas++;
    }
    return tabelasLidas;
};

window.importarMetadados = async function(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    let tabelasProcessadas = 0;
    const decoder = new TextDecoder("iso-8859-1"); // 🟢 RESOLVE O PROBLEMA DO ANSI/UNICODE

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.name.toLowerCase().endsWith('.zip')) {
            try {
                const zip = await JSZip.loadAsync(file);
                for (const path in zip.files) {
                    if (!zip.files[path].dir && path.toLowerCase().endsWith('.xml')) {
                        // Lê como array de bytes e decodifica como ISO-8859-1
                        const contentBytes = await zip.files[path].async("uint8array");
                        const xmlText = decoder.decode(contentBytes);
                        tabelasProcessadas += window.processarXMLMetadados(xmlText);
                    }
                }
            } catch (e) {
                await AppModal.alert(`Erro ao extrair ZIP: ${file.name}`);
            }
        } else {
            // Arquivo XML direto: Lê como buffer e decodifica
            const buffer = await file.arrayBuffer();
            const xmlText = decoder.decode(buffer);
            tabelasProcessadas += window.processarXMLMetadados(xmlText);
        }
    }

    if(tabelasProcessadas > 0) {
        if (window.renderizarDiagramaBanco) window.renderizarDiagramaBanco();
        document.getElementById('fileMetaInput').value = "";
        await AppModal.alert(`📚 ${tabelasProcessadas} tabelas importadas com sucesso!`, "Sucesso");
    }
};

document.getElementById('fileMetaInput').addEventListener('change', window.importarMetadados);