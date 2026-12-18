<style>
    #modal_editar_registro_seminario.modal {
        z-index: 1060;
    }

    #modal_editar_registro_seminario.modal.show {
        display: block !important;
        opacity: 1 !important;
    }
</style>

<div class="modal fade" id="modal_editar_registro_seminario" tabindex="-1" role="dialog"
    aria-labelledby="titulo_editar_registro_seminario" aria-hidden="true">
    <div class="modal-dialog" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="titulo_editar_registro_seminario">Editar registro</h5>
                <button type="button" class="close" data-bs-dismiss="modal" aria-label="Cerrar">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>
            <div class="modal-body">
                <form id="form_editar_registro_seminario">
                    <input type="hidden" id="editar_seminario_id">
                    <input type="hidden" id="editar_form_id">

                    <div class="form-group">
                        <label for="editar_nombre">Nombre</label>
                        <input type="text" class="form-control" id="editar_nombre" name="nombre" maxlength="255">
                    </div>

                    <div class="form-group">
                        <label for="editar_telefono">Teléfono</label>
                        <input type="text" class="form-control" id="editar_telefono" name="telefono"
                            maxlength="14" placeholder="(000) 000-0000" inputmode="numeric">
                    </div>

                    <div class="form-group">
                        <label for="editar_email">Correo electrónico</label>
                        <input type="email" class="form-control" id="editar_email" name="email" maxlength="255">
                    </div>

                    <div class="form-group">
                        <label for="editar_notas">Notas / comentario</label>
                        <textarea class="form-control" id="editar_notas" name="notas" rows="4" maxlength="2000"></textarea>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
                <button type="button" class="btn btn-primary" id="guardar_registro_seminario">Guardar</button>
            </div>
        </div>
    </div>
</div>
