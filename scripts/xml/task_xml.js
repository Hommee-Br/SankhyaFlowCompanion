window.extractTaskXML = function(doc) {
    const elements = doc.getElementsByTagName("*");
    
    for (let i = 0; i < elements.length; i++) {
        let el = elements[i];
        let tag = (el.localName || el.nodeName).toLowerCase();
        
        if (tag === "usertask" || tag === "task") {
            const taskId = el.getAttribute("id"); 
            if (!taskId) continue;
            
            const taskName = el.getAttribute("name") || taskId;
            window.mapTarefas.set(taskId, taskName); 
            
            if (typeof window.extrairForms === 'function') {
                window.extrairForms(el, taskId, taskName);
            }
        }
    }
};