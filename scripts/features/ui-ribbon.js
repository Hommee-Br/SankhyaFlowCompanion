document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        this.classList.add('active');
        
        const targetId = this.getAttribute('data-target'); document.getElementById(targetId).classList.add('active');
        const viewId = this.getAttribute('data-view');
        document.querySelectorAll('.main-view').forEach(v => v.classList.remove('active')); document.getElementById(viewId).classList.add('active');

        if(viewId === 'studio-view') {
            if(document.getElementById('toggleFormPreview').classList.contains('active')) {
                document.getElementById('diagramControls').style.display = 'none'; document.getElementById('previewControls').style.display = 'flex';
                if(typeof window.renderFormPreview === 'function') window.renderFormPreview(true);
            } else {
                document.getElementById('diagramControls').style.display = 'flex'; document.getElementById('previewControls').style.display = 'none';
            }
        }
    });
});

document.getElementById('toggleDiagrama').addEventListener('click', function(){
    this.classList.add('active'); document.getElementById('toggleFormPreview').classList.remove('active');
    document.getElementById('diagram-container').style.display = 'block'; document.getElementById('form-preview-container').style.display = 'none';
    document.getElementById('diagramControls').style.display = 'flex'; document.getElementById('previewControls').style.display = 'none';
});

document.getElementById('toggleFormPreview').addEventListener('click', function(){
    this.classList.add('active'); document.getElementById('toggleDiagrama').classList.remove('active');
    document.getElementById('diagram-container').style.display = 'none'; document.getElementById('form-preview-container').style.display = 'flex';
    document.getElementById('diagramControls').style.display = 'none'; document.getElementById('previewControls').style.display = 'flex';
    if(typeof window.renderFormPreview === 'function') window.renderFormPreview(false); 
});