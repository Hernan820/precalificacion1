let ID_formularios_contigo_mortgage = '7,3750,2893,3830';
let registrosSeminarioSeleccionado = null;

$(document).ready(function () {

    var ID_formulario_entrenosotras = 18;
    var ID_formulario_taxdeeds      = 323;

    axios.get(principalUrl + "seminarios/disponibles")
    .then((respuesta) => {
        let selectorSeminarios = $("#seminario_disponible");

        respuesta.data.forEach(function (seminario) {
            let fecha = moment.utc(seminario.fecha).format("DD/MM/YYYY");
            selectorSeminarios.append(
                $("<option>", {
                    value: seminario.id,
                    text: seminario.titulo + " - " + fecha
                })
            );
        });

        if (respuesta.data.length === 0) {
            $("#seminario-registros-mensaje")
                .removeClass("d-none")
                .text("No hay seminarios disponibles con fecha de hoy o posterior.");
        }
    })
    .catch((error) => {
        console.error("No se pudieron cargar los seminarios disponibles.", error);
        $("#seminario-registros-mensaje")
            .removeClass("d-none alert-info")
            .addClass("alert-danger")
            .text("No se pudieron cargar los seminarios disponibles.");
    });

    axios.get(principalUrl + "seminarios/finalizados")
    .then((respuesta) => {
        let selectorSeminarios = $("#seminario_finalizado");

        respuesta.data.forEach(function (seminario) {
            let fecha = moment.utc(seminario.fecha).format("DD/MM/YYYY");
            selectorSeminarios.append(
                $("<option>", {
                    value: seminario.id,
                    text: seminario.titulo + " - " + fecha
                })
            );
        });

        if (respuesta.data.length === 0) {
            $("#seminario-finalizado-mensaje")
                .removeClass("d-none")
                .text("No hay seminarios con fecha anterior a hoy.");
        }
    })
    .catch((error) => {
        console.error("No se pudieron cargar los seminarios finalizados.", error);
        $("#seminario-finalizado-mensaje")
            .removeClass("d-none alert-info")
            .addClass("alert-danger")
            .text("No se pudieron cargar los seminarios finalizados.");
    });

    axios.get(principalUrl + "seminarios/eliminados")
    .then((respuesta) => {
        let selectorSeminarios = $("#seletc_estados_eliminados");

        respuesta.data.forEach(function (seminario) {
            let fecha = moment.utc(seminario.fecha).format("DD/MM/YYYY");
            let etiqueta = seminario.deleted_at
                ? " (Seminario eliminado)"
                : " (Con registros eliminados)";
            selectorSeminarios.append(
                $("<option>", {
                    value: seminario.id,
                    text: seminario.titulo + " - " + fecha + etiqueta
                })
            );
        });

        if (respuesta.data.length === 0) {
            $("#seminario-eliminado-mensaje")
                .removeClass("d-none")
                .text("No hay seminarios eliminados ni seminarios con registros eliminados.");
        }
    })
    .catch((error) => {
        console.error("No se pudieron cargar los seminarios con registros eliminados.", error);
        $("#seminario-eliminado-mensaje")
            .removeClass("d-none alert-info")
            .addClass("alert-danger")
            .text("No se pudieron cargar los seminarios con registros eliminados.");
    });

    obtenerDatoPreregistro();
    obtenerDatosGuia();
    obtener_datos_evento_entre_nosotras(ID_formulario_entrenosotras);
    obtener_datos_evento_taxes_deeds(ID_formulario_taxdeeds);

    obtener_datos_form_contigo_mortgage(ID_formularios_contigo_mortgage);

    inicializarMascaraTelefonoEditar();

    $("#guardar_registro_seminario").off("click").on("click", guardarRegistroEditableSeminario);

});

function guardarRegistroEditableSeminario() {
    var seminarioId = $("#editar_seminario_id").val();
    var formId = $("#editar_form_id").val();

    if (!seminarioId || !formId) {
        Swal.fire({
            icon: "warning",
            text: "No se pudo identificar el seminario o el registro.",
        });
        return;
    }

    var $boton = $("#guardar_registro_seminario");
    $boton.prop("disabled", true).text("Guardando...");

    axios.put(
        principalUrl + "seminarios/" + seminarioId + "/registros/" + formId + "/editable",
        {
            nombre: $.trim($("#editar_nombre").val()),
            telefono: $.trim($("#editar_telefono").val()) || null,
            email: $.trim($("#editar_email").val()) || null,
            notas: $.trim($("#editar_notas").val()) || null,
        }
    )
    .then(function(respuesta) {
        $("#modal_editar_registro_seminario").modal("hide");
        Swal.fire({
            icon: "success",
            title: respuesta.data.message || "El registro se guardó correctamente.",
            showConfirmButton: false,
            timer: 1500,
        });

        if ($("#seminario_disponible").val()) {
            $("#seminario_disponible").trigger("change");
        } else if ($("#seminario_finalizado").val()) {
            $("#seminario_finalizado").trigger("change");
        }
    })
    .catch(function(error) {
        var mensaje = error.response && error.response.data
            ? (error.response.data.message || "No se pudo guardar el registro.")
            : "No se pudo guardar el registro.";

        if (error.response && error.response.data && error.response.data.errors) {
            mensaje = Object.values(error.response.data.errors).flat().join("<br>");
        }

        Swal.fire({
            icon: "error",
            html: mensaje,
        });
    })
    .finally(function() {
        $boton.prop("disabled", false).text("Guardar");
    });
}

function formatearTelefonoEditar(valor) {
    var digitos = String(valor || "").replace(/\D/g, "");

    if (digitos.length === 11 && digitos.charAt(0) === "1") {
        digitos = digitos.slice(1);
    }

    digitos = digitos.slice(0, 10);

    if (!digitos) {
        return "";
    }
    if (digitos.length <= 3) {
        return "(" + digitos + (digitos.length === 3 ? ")" : "");
    }
    if (digitos.length <= 6) {
        return "(" + digitos.slice(0, 3) + ") " + digitos.slice(3);
    }

    return "(" + digitos.slice(0, 3) + ") " +
        digitos.slice(3, 6) + "-" + digitos.slice(6);
}

function inicializarMascaraTelefonoEditar() {
    var $telefono = $("#editar_telefono");

    $telefono.on("input", function() {
        $(this).val(formatearTelefonoEditar($(this).val()));
    });

    $telefono.val(formatearTelefonoEditar($telefono.val()));
}


function mostrarAnimacion(mensaje_noti) {
    let timerInterval;
    Swal.fire({
      title: mensaje_noti,
      //html: "I will close in <b></b> milliseconds.",
      timerProgressBar: true,
      didOpen: () => {
        Swal.showLoading();
        const timer = Swal.getPopup().querySelector("b");
        timerInterval = setInterval(() => {
          timer.textContent = `${Swal.getTimerLeft()}`;
        }, 100);
      },
      willClose: () => {
        clearInterval(timerInterval);
      }
    });
  }

document.getElementById("modalcampanapersonalizada").addEventListener("click", function () {
    $(".estados_citas").prop("checked", false);
    $("#txtmensaje_per").val('');
    $('#modal_campana_perso').modal('show');
});

document.getElementById("btncampana_personalizad").addEventListener("click", function () {
    var mensaje_per = $("#txtmensaje_per").val();

    if (mensaje_per === ""){Swal.fire("¡Agrega un mensaje personalizado antes de enviar la campaña!");return;}
    if ($(".estados_citas:checked").length == 0) {Swal.fire("¡Selecciona a que estados quieres enviar la campaña!");return;}

    Swal.fire({
        text: "¿Estás seguro de enviar un mensaje a todos los clientes registrado a los estados que has seleccionado?",
        icon: "info",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: "   Si  ",
        cancelButtonText: "Cancelar",
    }).then((result) => {
        if (result.isConfirmed) {

            var estado_citas_enviar ;
            $(".estados_citas:checked").each(function (i,element) {
                if(i === 0){  
                estado_citas_enviar= $(element).val();
                }else{
                    estado_citas_enviar= estado_citas_enviar+','+ $(element).val(); 
                }
            });

            mostrarAnimacion("Enviando campaña");

            var datosmensaje = new FormData();
               datosmensaje.append("mensajetext",mensaje_per);
               datosmensaje.append("estado_citas",estado_citas_enviar);

            axios.post(principalUrl + "campana/mensajes",datosmensaje)
                .then((respuesta) => {
                    Swal.close();
                  if (respuesta.data == 1) {
                    
                   Swal.fire({
                    position: "top-center",
                    icon: "success",
                    title: "Campaña enviada de manera exitosa!",
                    showConfirmButton: false,
                   });
                   location.reload();
                  } 
                })
                .catch((error) => {
                    if (error.response) {
                        Swal.close();
                        console.log(error.response.data);
                    }
                });
        } 
    });
});


function obtener_datos_evento_entre_nosotras(id_formulario) {

    axios.post(principalUrl + "datos/form_evento/"+id_formulario)
        .then((respuesta) => {

        const data = respuesta.data.estado_counts; // { 4: 2, 5: 2, 6: 1, sin_estado: 2 };
        const labels = { 4:'confirmado', 5:'no answer', 6:'cancelado', sin_estado:'sin estado', total_registros:'total registros' };

        const filas = Object.entries(data).map(([id, cantidad]) => ({
            id,
            estado: labels[id] ?? `Estado ${id}`,
            cantidad
        }));

        filas.forEach(function(element,i){
             var color = '';
            if (element.id == 6) {
                color = '#f79687';
            }else if(element.id == 4){
                color = '#a8ffb3';
            }else if (element.id == 5) {    
                color = '#eec08d';
            }

            $("#tbl_estados_entrenosotras thead tr ").append(`<th class="border border-dark" style="background-color:${color}"  scope="col">${element.estado}</th>`);
            $("#tbl_estados_entrenosotras tbody tr").append(`<td class="border border-dark" style="background-color:${color}" >${element.cantidad}</td>`);
        });

        tbl_Evento_Entre_Nosotras(respuesta.data.data);            
    })
    .catch((error) => {
        if (error.response) {
            console.log(error.response.data);
        }
    });
}


function obtener_datos_evento_taxes_deeds(id_formulario) {

    axios.post(principalUrl + "datos/form_evento/"+id_formulario)
        .then((respuesta) => {

        const data = respuesta.data.estado_counts; // { 4: 2, 5: 2, 6: 1, sin_estado: 2 };
        const labels = { 4:'confirmado', 5:'no answer', 6:'cancelado', sin_estado:'sin estado', total_registros:'total registros' };

        const filas = Object.entries(data).map(([id, cantidad]) => ({
            id,
            estado: labels[id] ?? `Estado ${id}`,
            cantidad
        }));

        filas.forEach(function(element,i){
             var color = '';
            if (element.id == 6) {
                color = '#f79687';
            }else if(element.id == 4){
                color = '#a8ffb3';
            }else if (element.id == 5) {
                color = '#eec08d';
            }

            $("#tbl_estados_tax thead tr ").append(`<th class="border border-dark" style="background-color:${color}"  scope="col">${element.estado}</th>`);
            $("#tbl_estados_tax tbody tr").append(`<td class="border border-dark" style="background-color:${color}" >${element.cantidad}</td>`);
        });

        tbl_Evento_taxes_deeds(respuesta.data.data);            
    })
    .catch((error) => {
        if (error.response) {
            console.log(error.response.data);
        }
    });
}

function obtener_datos_form_contigo_mortgage(id_formularios) {

    axios.post(principalUrl + "datos/form_principal",
        {id_formularios: id_formularios,}
    )
    .then((respuesta) => {

        tblformulario_eliminados(respuesta.data.eliminados);
        tblformulario(respuesta.data.no_eliminados);            

    })
    .catch((error) => {
        if (error.response) {
            console.log(error.response.data);
        }
    });
}


function obtenerDatoPreregistro() {
  
    axios.post(principalUrl + "seminarios-preregistro")
    .then((respuesta) => {

        let sin_estado = 0;
        let confirmado = 0;
        let no_answer = 0;
        let cancelado = 0;
        const datosSemiPre = respuesta.data
            .filter((item) => item.estado_registro != 0)
            .map((item) => {
                const estadoRegistro = item.estado_registro;
                let estadoRegistroTexto = "";

                if (estadoRegistro == null || estadoRegistro === "") {
                    sin_estado++;
                } else if (estadoRegistro == 4) {
                    estadoRegistroTexto = "Confirmado";
                    confirmado++;
                } else if (estadoRegistro == 5) {
                    estadoRegistroTexto = "No answer";
                    no_answer++;
                } else if (estadoRegistro == 6) {
                    estadoRegistroTexto = "Cancelado";
                    cancelado++;
                }

                let tipoPreregistro = item.estado || "";
                if (tipoPreregistro === "pre_resgistro") {
                    tipoPreregistro = "Preregistro (anterior)";
                } else if (tipoPreregistro === "preregistro-seminario") {
                    tipoPreregistro = "Preregistro-seminario";
                }

                return {
                    id_forms: item.form_id,
                    fecha: moment(item.form_date, "YYYY-MM-DD HH:mm:ss").format("ddd DD MMM YYYY hh:mm A"),
                    Nombre: item.Nombre || "",
                    "Teléfono": item["Teléfono"] || "",
                    estado: tipoPreregistro,
                    Comentario: item.Comentario || "",
                    estado_reg: estadoRegistroTexto,
                    total: Number(item.total_seguimiento) || 0,
                };
            });

    $("#contador-semi-pre").find('td:eq(0)').text(sin_estado);
    $("#contador-semi-pre").find('td:eq(1)').text(confirmado);
    $("#contador-semi-pre").find('td:eq(2)').text(no_answer);
    $("#contador-semi-pre").find('td:eq(3)').text(cancelado);
    var total = sin_estado+confirmado+cancelado+no_answer;

    $("#contador-semi-pre").find('td:eq(4)').text(total);

    tbl_semPreRegistro(datosSemiPre);

    })
    .catch((error) => {
        if (error.response) {
            console.log(error.response.data);
        }
    });  
}

function tblformulario(datosFiltrados){
    var rol_usuario = $("#rol").val();
   var tblfomrcontigo = $("#registro_clientes").DataTable();
   tblfomrcontigo.destroy();

    tblfomrcontigo = $("#registro_clientes").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
           lengthChange: true,
            lengthMenu: [ [10, 25, 50, 100, -1], [10, 25, 50, 100, "Todos"] ],
        pageLength: 20,
        bInfo: false,
        order: [[0, "desc"]],
        data: datosFiltrados,
        columns: [
            { data: 'form_id',
                width: "50px",
                render: function (data, type, row, meta) {
                    return meta.row + 1;
                }
            },
            { data: 'form_date',
            width: "150px",
                render: function (data, type, row, meta) {
                   var fechaformt = moment(data, "YYYY-MM-DD HH:mm:ss").format("ddd DD MMM YYYY <br> hh:mm A") +" - NY"

                    return fechaformt;
                }
            },
            { data: 'nombre' ,
            width: "100px" },
            { data: 'telefono' ,
            width: "100px" },
            { data: 'descripcion',
            width: "100px",
                render: function (data, type, row, meta) {
                    var id_form_downpayment = row['form_post_id'];
                    if (id_form_downpayment == '3750') {
                        return 'Down Payment: '+data;
                    }

                    return data;
                }
             },
            { data: 'form_post_id',
                width: "100px",
                render: function (data, type, row) {
                    
                    if (data == '2893') {
                        return 'Campaña Renta';
                    }else if (data == '7') {
                        return 'Formulario Principal';
                    }else if (data == '3750') {
                        return 'Formulario Down Payment';
                    }else if (data == '3830') {
                        return 'Refinanciamiento formulario';
                    } 
                    else {
                        return '';  
                    }
                },
            },
            {
                data: "nombre_usuario_asignado",
                width: "100px",
                className: "text-center",
            },
            {
                data: "total_seguimiento",
                width: "25px",
                className: "text-center",
                render: function (data, type, row) {
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">`+data+`</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "form_id",
            width: "100px" ,
            render: function (data, type, row) {

                if(rol_usuario === "administrador"){
                    return `
                    <select 
                        id="usuario_opcion" 
                        onchange="opcionesformcontigo(this, ${data},this.closest('tr'))" 
                        class="form-control form-select-sm opciones"  
                        placeholder="" 
                        style="width: 50% !important; display: initial !important; height: calc(2.05rem + 2px) !important;"
                    >
                        <option selected disabled>Acciones</option>
                        <option value="1">Seguimiento</option>
                        <option value="2">Eliminar</option>
                        <option value="3">Bitacora</option>
                    </select>
                    `;
                }else if(rol_usuario === "usuario"){
                    return `
                    <select 
                        id="usuario_opcion" 
                        onchange="opcionesformcontigo(this, ${data},this.closest('tr'))" 
                        class="form-control form-select-sm opciones"  
                        placeholder="" 
                        style="width: 50% !important; display: initial !important; height: calc(2.05rem + 2px) !important;"
                    >
                        <option selected disabled>Acciones</option>
                        <option value="1">Seguimiento</option>
                    </select>
                    `;
                }
            }
        },
        ],
        // columnDefs: [
        //     {
        //         targets: 1,
        //         type: 'date-ddmmyyyy' 
        //     }
        // ]    
    });

    jQuery.extend(jQuery.fn.dataTableExt.oSort, {
        'date-ddmmyyyy-pre': function (a) {
            // Formato: vie. 10 nov. 2023 06:54 PM
            var months = {
                'ene.': 1, 'feb.': 2, 'mar.': 3, 'abr.': 4, 'may.': 5, 'jun.': 6,
                'jul.': 7, 'ago.': 8, 'sep.': 9, 'oct.': 10, 'nov.': 11, 'dic.': 12
            };
            var dateParts = a.split(' ');
            var day = parseInt(dateParts[1]);
            var month = months[dateParts[2].toLowerCase()];
            var year = parseInt(dateParts[3]);
            var timeParts = dateParts[4].split(':');
            var hour = parseInt(timeParts[0]);
            var minutes = parseInt(timeParts[1]);
            var period = dateParts[5].toUpperCase();
    
            if (period === 'PM' && hour < 12) {
                hour += 12;
            }
            var isoDate = new Date(year, month - 1, day, hour, minutes).toISOString();
            return isoDate;
        },
        'date-ddmmyyyy-asc': function (a, b) {
            return a.localeCompare(b);
        },
        'date-ddmmyyyy-desc': function (a, b) {
            return b.localeCompare(a);
        }
    });
}

function tblformulario_seminarios(datosFiltrados_seminarios){
    var rol_usuario = $("#rol").val();
    var contadorfilas = 1;
   var tblfomrseminario = $("#registro_clientes_seminarios").DataTable();
       tblfomrseminario.destroy();

    tblfomrseminario = $("#registro_clientes_seminarios").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
        lengthChange: false,
        pageLength: 20,
        bInfo: false,
        order: [[0,"desc"]],
        data: datosFiltrados_seminarios,
        columns: [
            { data: 'id_forms',
            width: "45px",
            render: function (data, type, row) {
                moment.locale('es');
                if (type === 'display') {
                    var total = contadorfilas++;
                    return total;
                } else {
                    return data;
                }
            }
            },
            { data: 'fecha',
            width: "100px" },
            { data: 'Nombre' ,
            width: "100px" },
            { data: 'Teléfono' ,
            width: "100px" },
            { data: 'estado' ,
            width: "100px",
            render: function (data, type, row) {
              
                if (data.includes('*')){
                  var dataestadofecha = data.split('*');
                  var dataestado = dataestadofecha[0].split('_');

                  if (dataestadofecha.length == 3) {
                    var  displayText = (dataestado.length > 1 ? `${dataestado[0]} ${dataestado[1]}` : dataestado[0]) + ` - ${dataestadofecha[1]} (${dataestadofecha[2]})`; 
                  }else{
                    var  displayText = (dataestado.length > 1 ? `${dataestado[0]} ${dataestado[1]}` : dataestado[0]) + ` - ${dataestadofecha[1]}`; 
                  }
                    return displayText;
                }else{

                  var stateParts = data.split('_');
                  var displayText = stateParts.length > 1 ? `${stateParts[0]} ${stateParts[1]}` : stateParts[0];
                    return displayText;
                }
            },
            },
            { data: 'Comentario', width: "50px" },
           
            {data: 'estado_id',  width: "40px",
                render: function (data, type, row) {

                    var icono = '';
                    if (data == 4 ) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/confirmado.png">';
                    }else if (data == 5) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/telefono.png">';
                    }else if (data == 6) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/botonx.png">';
                    }else if (data == 0) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/reloj.png">';  
                    }
                    return icono ;
                },
            },
            { data: "total",
                width: "25px",
                className: "text-center",
                render: function (data, type, row) {
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">`+data+`</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "id_forms",
            width: "100px" ,
            render: function (data, type, row) {

                if(rol_usuario === "administrador"){
                return (
                    `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                    , this.closest('tr'),'tblseminario')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="7">Editar</option><option value="1">Seguimiento</option><option value="2">Eliminar</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                );
                }else if(rol_usuario === "usuario"){
                    return (
                        `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                        , this.closest('tr'),'tblseminario')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="1">Seguimiento</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                    );
                }
            }
            },
        ],
        columnDefs: [
            {
                target: [0],
                visible: false
            },
            {
                aTargets: [6],
                fnCreatedCell: function (nTd, sData, oData, iRow, iCol) {
                    if (sData == 4) {
                        $(nTd)
                            .css("background-color", "#00FE1F")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    } else if (sData == 6) {
                        $(nTd)
                            .css("background-color", "#FE2300")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    }  else if (sData == 5) {
                        $(nTd)
                            .css("background-color", "#F88503")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    }else if (sData == 0) {
                        $(nTd)
                            .css("background-color", "#FEE700")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    }
                },
            },
        ]
    });

}


function tblformulario_seminarios_fin(semina_finalizado){
    var rol_usuario = $("#rol").val();
   var tblfomrseminario = $("#tbl_seminarios_finalizados").DataTable();
       tblfomrseminario.destroy();

    tblfomrseminario = $("#tbl_seminarios_finalizados").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
        lengthChange: false,
        pageLength: 20,
        bInfo: false,
        order: [[0,"desc"]],
        data: semina_finalizado,
        columns: [
            { data: 'id_forms',
            width: "100px"},
            { data: 'fecha',
            width: "100px" },
            { data: 'Nombre' ,
            width: "100px" },
            { data: 'Teléfono' ,
            width: "100px" },
            { data: 'estado' ,
            width: "100px",
            render: function (data, type, row) {
              
                if (data.includes('*')){
                  var dataestadofecha = data.split('*');
                  var dataestado = dataestadofecha[0].split('_');
                  var  displayText = (dataestado.length > 1 ? `${dataestado[0]} ${dataestado[1]}` : dataestado[0]) + ` - ${dataestadofecha[1]}`; 
                    return displayText;
                }else{

                  var stateParts = data.split('_');
                  var displayText = stateParts.length > 1 ? `${stateParts[0]} ${stateParts[1]}` : stateParts[0];
                    return displayText;
                }
            },
            },
            { data: 'Comentario',
            width: "50px" },
            { data: 'estado_reg',
            width: "50px" },
            { data: "total",
                width: "25px",
                className: "text-center",
                render: function (data, type, row) {
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">`+data+`</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "id_forms",
            width: "100px" ,
            render: function (data, type, row) {

                if(rol_usuario === "administrador"){
                return (
                    `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                    , this.closest('tr'),'tblsemifinalizado')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="7">Editar</option><option value="1">Seguimiento</option><option value="2">Eliminar</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                );
                }else if(rol_usuario === "usuario"){
                    return (
                        `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                        , this.closest('tr'),'tblsemifinalizado')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="1">Seguimiento</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                    );
                }
            }
            },
        ],
        columnDefs: [
            {
                target: [0],
                visible: false
            }
        ]
    });
}

function tblformulario_seminarios_eliminado(datosFiltrados_seminarios){
    var rol_usuario = $("#rol").val();
   var tblfomrseminaio_eliminado = $("#registro_clientes_seminarios_eliminados").DataTable();
   tblfomrseminaio_eliminado.destroy();

    tblfomrseminaio_eliminado = $("#registro_clientes_seminarios_eliminados").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
        lengthChange: false,
        pageLength: 20,
        bInfo: false,
        order: [[0,"desc"]],
        data: datosFiltrados_seminarios,
        columns: [
            { data: 'id_forms',
            width: "100px" },
            { data: 'fecha',
            width: "100px" },
            { data: 'Nombre' ,
            width: "100px" },
            { data: 'Teléfono' ,
            width: "100px" },
            { data: 'estado' ,
            width: "100px",
            render: function (data, type, row) {
              
                if (data.includes('*')){
                  var dataestadofecha = data.split('*');
                  var dataestado = dataestadofecha[0].split('_');
                  var  displayText = (dataestado.length > 1 ? `${dataestado[0]} ${dataestado[1]}` : dataestado[0]) + ` - ${dataestadofecha[1]}`; 
                    return displayText;
                }else{

                  var stateParts = data.split('_');
                  var displayText = stateParts.length > 1 ? `${stateParts[0]} ${stateParts[1]}` : stateParts[0];
                    return displayText;
                }
            },
            },
            { data: 'Comentario',
            width: "100px" },
            {
                data: "total",
                width: "25px",
                className: "text-center",
                render: function (data, type, row) {
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">`+data+`</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "id_forms",
            width: "100px"  ,
            render: function (data, type, row) {

                if(rol_usuario === "administrador"){
                    return `
                    <select 
                        id="usuario_opcion" 
                        onchange="opcionesformcontigo(this, ${data},this.closest('tr'))" 
                        class="form-control form-select-sm opciones"  
                        placeholder="" 
                        style="width: 50% !important; display: initial !important; height: calc(2.05rem + 2px) !important;"
                    >
                        <option selected disabled>Acciones</option>
                        <option value="1">Seguimiento</option>
                        <option value="3">Bitacora</option>
                    </select>
                    `;
                }else if(rol_usuario === "usuario"){
                    return `
                    <select 
                        id="usuario_opcion" 
                        onchange="opcionesformcontigo(this, ${data},this.closest('tr'))" 
                        class="form-control form-select-sm opciones"  
                        placeholder="" 
                        style="width: 50% !important; display: initial !important; height: calc(2.05rem + 2px) !important;"
                    >
                        <option selected disabled>Acciones</option>
                        <option value="1">Seguimiento</option>
                    </select>
                    `;
                }
            }
        },
        ]
    });

}

function tblformulario_eliminados(datosFiltrados_eliminados){
    var rol_usuario = $("#rol").val();
   var tblfomrcontigoelimin = $("#registro_clientes_eliminados").DataTable();
   tblfomrcontigoelimin.destroy();

    tblfomrcontigoelimin = $("#registro_clientes_eliminados").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
        lengthChange: false,
        pageLength: 20,
        bInfo: false,
        order: [[0, "desc"]],
        data: datosFiltrados_eliminados,
        columns: [
            { data: 'form_id',
            width: "100px",
                render: function (data, type, row, meta) {
                    return meta.row + 1;
                } 
            },
            { data: 'form_date',
            width: "100px" ,
                render: function (data, type, row, meta) {
                   var fechaformt = moment(data, "YYYY-MM-DD HH:mm:ss").format("ddd DD MMM YYYY hh:mm A")
                    return fechaformt;
                }
            },
            { data: 'nombre' ,
            width: "100px" },
            { data: 'telefono' ,
            width: "100px" },
            { data: 'descripcion',
            width: "100px",
                render: function (data, type, row, meta) {
                    var id_form_downpayment = row['form_post_id'];
                    if (id_form_downpayment == '3750') {
                        return 'Down Payment: '+data;
                    }
                    return data;
                }
            },
            { data: 'form_post_id',
                width: "100px",
                render: function (data, type, row) {
                    
                    if (data == '2893') {
                        return 'Campaña Renta';
                    }else if (data == '7') {
                        return 'Formulario Principal';
                    }else if (data == '3750') {
                        return 'Formulario Down Payment';
                    } else if (data == '3830') {
                        return 'Refinanciamiento formulario';
                    } 
                    else {
                        return '';  
                    }
                },
            },
            {
                data: "total_seguimiento",
                width: "25px",
                className: "text-center",
                render: function (data, type, row) {
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">`+data+`</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "form_id",
            width: "100px" ,
            render: function (data, type, row) {

                if(rol_usuario === "administrador"){
                    return `
                    <select 
                        id="usuario_opcion" 
                        onchange="opcionesformcontigo(this, ${data},this.closest('tr'))" 
                        class="form-control form-select-sm opciones"  
                        placeholder="" 
                        style="width: 50% !important; display: initial !important; height: calc(2.05rem + 2px) !important;"
                    >
                        <option selected disabled>Acciones</option>
                        <option value="1">Seguimiento</option>
                        <option value="3">Bitacora</option>
                    </select>
                    `;

                }else if(rol_usuario === "usuario"){
                    return `
                    <select 
                        id="usuario_opcion" 
                        onchange="opcionesformcontigo(this, ${data},this.closest('tr'))" 
                        class="form-control form-select-sm opciones"  
                        placeholder="" 
                        style="width: 50% !important; display: initial !important; height: calc(2.05rem + 2px) !important;"
                    >
                        <option selected disabled>Acciones</option>
                        <option value="1">Seguimiento</option>
                    </select>
                    `;
                }
            }
        },
        ],

    });
}

function tbl_semPreRegistro(datosSemiPre) {

    var rol_usuario = $("#rol").val();
   var tblfomrsemiPre = $("#tbl_semi_pre_registro").DataTable();
       tblfomrsemiPre.destroy();

   var tblfomrsemiPre = $("#tbl_semi_pre_registro").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
        lengthChange: false,
        pageLength: 20,
        bInfo: false,
        order: [[0,"desc"]],
        data: datosSemiPre,
        columns: [
            { data: 'id_forms',
            width: "100px"},
            { data: 'fecha',
            width: "100px" },
            { data: 'Nombre' ,
            width: "100px" },
            { data: 'Teléfono' ,
            width: "100px" },
            { data: 'estado' ,
            width: "100px",
            render: function (data, type, row) {
              
                if (data.includes('*')){
                  var dataestadofecha = data.split('*');
                  var dataestado = dataestadofecha[0].split('_');
                  var  displayText = (dataestado.length > 1 ? `${dataestado[0]} ${dataestado[1]}` : dataestado[0]) + ` - ${dataestadofecha[1]}`; 
                    return displayText;
                }else if(data.includes('_')){

                  var stateParts = data.split('_');
                  var displayText = stateParts.length > 1 ? `${stateParts[0]} ${stateParts[1]}` : stateParts[0];
                    return displayText;
                }else{
                    return data; 
                }
            },
            },
            { data: 'Comentario',
            width: "50px" },
            { data: 'estado_reg',
            width: "50px" },
            { data: "total",
                width: "25px",
                className: "text-center",
                render: function (data, type, row) {
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">`+data+`</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "id_forms",
            width: "100px" ,
            render: function (data, type, row) {

                if(rol_usuario === "administrador"){
                return (
                    `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                    , this.closest('tr'),'tblpreregistro')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="1">Seguimiento</option><option value="2">Eliminar</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                );
                }else if(rol_usuario === "usuario"){
                    return (
                        `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                        , this.closest('tr'),'tblpreregistro')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="1">Seguimiento</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                    );
                }
            }
            },
        ],
    });
}


function tbl_Evento_Entre_Nosotras(datosEntreNosotroas) {

    var rol_usuario = $("#rol").val();
   var tblfomrsemiPre = $("#tbl_evento_entre_nosotras").DataTable();
       tblfomrsemiPre.destroy();

   var tblfomrsemiPre = $("#tbl_evento_entre_nosotras").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
            lengthMenu: [[10, 20, 50, 100, -1], [10, 20, 50, 100, "Todos"]],
            pageLength: 20,
            bInfo: false,
            order: [[0,"asc"]],
            data: datosEntreNosotroas,
            columns: [
            { data: 'id_forms', width: "100px",
                render: function (data, type, row, meta) {
                    return meta.row + 1;
                }
            },
            { data: 'form_date' ,width: "100px",
                render: function (data, type, row) {
                    moment.locale('es');
                    if (type === 'display') {
                        return moment(data).format("ddd. DD MMM. YYYY");
                    } else {
                        return data;
                    }
                }
            },
            { data: 'nombre'    ,width: "100px" },
            { data: 'telefono'  ,width: "100px"
                ,render: function (data, type, row) {
                    if (data) {
                        return data;
                    } else {
                        return 'No proporcionado';
                    }
                }
             },
            { data: 'ciudad'    ,width: "100px",
                render: function (data, type, row) {
                    if (data.includes('*')){
                        var dataestadofecha = data.split('*');
                        var dataestado = dataestadofecha[0].split('_');
                        var  displayText = (dataestado.length > 1 ? `${dataestado[0]} ${dataestado[1]}` : dataestado[0]) + ` - ${dataestadofecha[1]}`; 
                        return displayText;
                    }else if(data.includes('_')){
                        var stateParts = data.split('_');
                        var displayText = stateParts.length > 1 ? `${stateParts[0]} ${stateParts[1]}` : stateParts[0];
                        return displayText;
                    }else{
                        return data; 
                    }
                },
            },
            { data: 'estado', defaultContent: '',  width: "50px",
                render: function (data, type, row) {

                    if (!data && data !== 0) { return '';}

                    if (type === 'display') {

                        var icono = '';
                        if (data == 4 ) {
                            icono = '<img class="center-icon" src="' +principalUrl +'iconos/confirmado.png">';
                        }else if (data == 5) {
                            icono = '<img class="center-icon" src="' +principalUrl +'iconos/telefono.png">';
                        }else if (data == 6) {
                            icono = '<img class="center-icon" src="' +principalUrl +'iconos/botonx.png">';
                        }else if (data == 0) {
                            icono = '<img class="center-icon" src="' +principalUrl +'iconos/reloj.png">';  
                        }

                        return icono;
                    } else {
                        return data;
                    }
                },
            },
            { data: "total_seguimiento", width: "25px", className: "text-center",
                render: function (data, type, row) {
                    var contador = data || 0; // Asegurarse de que data no sea undefined
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">${contador}</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "form_id", width: "100px" ,
                render: function (data, type, row) {

                    var estadoOpcion = '';

                    if(rol_usuario === "administrador"){
                        return (
                            `<select id="usuario_opcion" onchange="opcioneseminarios(this,${data}
                            , this.closest('tr'),'tbl_entrenosotras')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;">
                                <option selected="selected" disabled selected>Acciones</option>
                                <option ${estadoOpcion} value="1">Seguimiento</option>
                                <option ${estadoOpcion} value="2">Eliminar</option>
                                <option ${estadoOpcion} value="4">Confirmado</option>
                                <option ${estadoOpcion} value="5">No answer</option>
                                <option ${estadoOpcion} value="6">cancelado</option>
                                <option ${estadoOpcion} value="3">Bitacora</option>
                                </select>`
                        );
                    }else if(rol_usuario === "usuario"){
                        return (
                            `<select id="usuario_opcion" onchange="opcioneseminarios(this,${data}
                            , this.closest('tr'),'tbl_entrenosotras')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;">
                                <option selected="selected" disabled selected>Acciones</option>
                                <option ${estadoOpcion} value="1">Seguimiento</option>
                                <option ${estadoOpcion} value="4">Confirmado</option>
                                <option ${estadoOpcion} value="5">No answer</option>
                                <option ${estadoOpcion} value="6">cancelado</option>
                                <option ${estadoOpcion} value="3">Bitacora</option>
                                </select>`
                        );
                    }
                }
            },
        ],
        columnDefs: [
            {
                aTargets: [5],
                fnCreatedCell: function (nTd, sData, oData, iRow, iCol) {
                    if (sData == 4) {
                        $(nTd)
                            .css("background-color", "#00FE1F")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    } else if (sData == 6) {
                        $(nTd)
                            .css("background-color", "#FE2300")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    }  else if (sData == 5) {
                        $(nTd)
                            .css("background-color", "#F88503")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    }
                },
            },
        ]
    });
}


function tbl_Evento_taxes_deeds(datosTaxesDeeds) {

    var rol_usuario = $("#rol").val();
   var tblfomrsemiPre = $("#tbl_evento_tax_deeds").DataTable();
       tblfomrsemiPre.destroy();

   var tblfomrsemiPre = $("#tbl_evento_tax_deeds").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
            lengthMenu: [[10, 20, 50, 100, -1], [10, 20, 50, 100, "Todos"]],
            pageLength: 20,
            bInfo: false,
            order: [[0,"asc"]],
            data: datosTaxesDeeds,
            columns: [
            { data: 'id_forms', width: "100px",
                render: function (data, type, row, meta) {
                    return meta.row + 1;
                }
            },
            { data: 'form_date' ,width: "100px",
                render: function (data, type, row) {
                    moment.locale('es');
                    if (type === 'display') {
                        return moment(data).format("ddd. DD MMM. YYYY");
                    } else {
                        return data;
                    }
                }
            },
            { data: 'nombre'    ,width: "100px" },
            { data: 'telefono'  ,width: "100px"
                ,render: function (data, type, row) {
                    if (data) {
                        return data;
                    } else {
                        return 'No proporcionado';
                    }
                }
             },
            { data: 'ciudad'    ,width: "100px",
                render: function (data, type, row) {
                    if (data.includes('*')){
                        var dataestadofecha = data.split('*');
                        var dataestado = dataestadofecha[0].split('_');
                        var  displayText = (dataestado.length > 1 ? `${dataestado[0]} ${dataestado[1]}` : dataestado[0]) + ` - ${dataestadofecha[1]}`; 
                        return displayText;
                    }else if(data.includes('_')){
                        var stateParts = data.split('_');
                        var displayText = stateParts.length > 1 ? `${stateParts[0]} ${stateParts[1]}` : stateParts[0];
                        return displayText;
                    }else{
                        return data; 
                    }
                },
            },
            { data: 'estado', defaultContent: '',  width: "50px",
                render: function (data, type, row) {

                    if (!data && data !== 0) { return '';}

                    var icono = '';
                    if (data == 4 ) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/confirmado.png">';
                    }else if (data == 5) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/telefono.png">';
                    }else if (data == 6) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/botonx.png">';
                    }else if (data == 0) {
                        icono = '<img class="center-icon" src="' +principalUrl +'iconos/reloj.png">';  
                    }

                    return icono;
                },
            },
            { data: "total_seguimiento", width: "25px", className: "text-center",
                render: function (data, type, row) {
                    var contador = data || 0; // Asegurarse de que data no sea undefined
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">${contador}</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "form_id", width: "100px" ,
                render: function (data, type, row) {

                    var estadoOpcion = '';

                    if(rol_usuario === "administrador"){
                        return (
                            `<select id="usuario_opcion" onchange="opcioneseminarios(this,${data}
                            , this.closest('tr'),'tbl_entrenosotras')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;">
                                <option selected="selected" disabled selected>Acciones</option>
                                <option ${estadoOpcion} value="1">Seguimiento</option>
                                <option ${estadoOpcion} value="2">Eliminar</option>
                                <option ${estadoOpcion} value="4">Confirmado</option>
                                <option ${estadoOpcion} value="5">No answer</option>
                                <option ${estadoOpcion} value="6">cancelado</option>
                                <option ${estadoOpcion} value="3">Bitacora</option>
                                </select>`
                        );
                    }else if(rol_usuario === "usuario"){
                        return (
                            `<select id="usuario_opcion" onchange="opcioneseminarios(this,${data}
                            , this.closest('tr'),'tbl_entrenosotras')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;">
                                <option selected="selected" disabled selected>Acciones</option>
                                <option ${estadoOpcion} value="1">Seguimiento</option>
                                <option ${estadoOpcion} value="4">Confirmado</option>
                                <option ${estadoOpcion} value="5">No answer</option>
                                <option ${estadoOpcion} value="6">cancelado</option>
                                <option ${estadoOpcion} value="3">Bitacora</option>
                                </select>`
                        );
                    }
                }
            },
        ],
        columnDefs: [
            {
                aTargets: [5],
                fnCreatedCell: function (nTd, sData, oData, iRow, iCol) {
                    if (sData == 4) {
                        $(nTd)
                            .css("background-color", "#00FE1F")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    } else if (sData == 6) {
                        $(nTd)
                            .css("background-color", "#FE2300")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    }  else if (sData == 5) {
                        $(nTd)
                            .css("background-color", "#F88503")
                            .css("color", "#4F8A10")
                            .css("font-weight", "bold")
                            .css("text-align", "center");
                    }
                },
            },
        ]
    });
}


function vistaregistro(){
    location.href = principalUrl + "vis_usuarios";
}

function opcionesformcontigo(option, id, row) {
    var opt = $(option).val();

    if (opt == 1) {
        lista_seguimientos(id);
        $("#registropre_id").val(id);
        $("#modal_seguimiento").modal("show");
    } else if (opt == 2) {
        var estadoeli = 0;
        Swal.fire({
            title: "Eliminar",
            text: "¿Estas seguro de eliminar el registro?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#3085d6",
            cancelButtonColor: "#d33",
            confirmButtonText: "Continuar",
            cancelButtonText: "Cancelar",
        }).then((result) => {
            if (result.isConfirmed) {
                axios.post(principalUrl + "registro/estado_resgitro/"+id+"/"+estadoeli)
                    .then((respuesta) => {
                        $(row).hide();
                        Swal.fire({
                            position: "top-end",
                            icon: "success",
                            title: "Registro eliminado",
                            showConfirmButton: false,
                            timer: 1200,
                        });
                    })
                    .catch((error) => {
                        if (error.response) {
                            console.log(error.response.data);
                        }
                    });
            } else {
            }
        });
    }else if (opt == 3) {

        axios.post(principalUrl + "registro/bitacora/"+id)
        .then((respuesta) => {
            $('#lista_bitacora').html('');

            if(respuesta.data.length === 0){
                Swal.fire({
                    position: "top-center",
                    icon: "info",
                    title: "No tiene bitacoras",
                    showConfirmButton: false,
                });
                return;
            }
            respuesta.data.forEach(function (element) {
                if(element.accion != 'Se creo la cita' || element.accion != 'reagendado'  ){
                    $("#lista_bitacora").append(
                        "<tr class='filas'><td>" +element.name+"</td><td>" + moment(element.fecha, "YYYY-MM-DD hh:mm A").format("DD-MMM-YY")  + "</td><td>" + moment(element.fecha, "YYYY-MM-DD hh:mm A").format("hh:mm A")  + "</td><td>" + element.accion +"</td></tr>"
                    );
                }
            });     
            $("#modal_bitacora_fmr").modal("show");
        })
        .catch((error) => {
            if (error.response) {
                console.log(error.response.data);
            }
        });

    }

    $(option).prop("selectedIndex", 0);
}

function opcioneseminarios(option, id, row,tbl) {
    var opt = $(option).val();

    if (opt == 7) {
        abrirModalEditarRegistroSeminario(id, tbl);
    } else if (opt == 1) {
        lista_seguimientos(id);
        $("#registropre_id").val(id);
        $("#modal_seguimiento").modal("show");
    } else if (opt == 2) {
        var estadoeli = 0;
        Swal.fire({
            title: "Eliminar",
            text: "¿Estas seguro de eliminar el registro?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#3085d6",
            cancelButtonColor: "#d33",
            confirmButtonText: "Continuar",
            cancelButtonText: "Cancelar",
        }).then((result) => {
            if (result.isConfirmed) {
                axios.post(principalUrl + "registro/estado_resgitro/"+id+"/"+estadoeli)
                    .then((respuesta) => {
                        $(row).hide();

                        Swal.fire({
                            position: "top-end",
                            icon: "success",
                            title: "Registro eliminado",
                            showConfirmButton: false,
                            timer: 1200,
                        });
                    })
                    .catch((error) => {
                        if (error.response) {
                            console.log(error.response.data);
                        }
                    });
            } else {
            }
        });
    }else if (opt == 3) {

        axios.post(principalUrl + "registro/bitacora/"+id)
        .then((respuesta) => {
            $('#lista_bitacora').html('');

            if(respuesta.data.length === 0){
                Swal.fire({
                    position: "top-center",
                    icon: "info",
                    title: "No tiene bitacoras",
                    showConfirmButton: false,
                });
                return;
            }
            respuesta.data.forEach(function (element) {
                if(element.accion != 'Se creo la cita' || element.accion != 'reagendado'  ){
                    $("#lista_bitacora").append(
                        "<tr class='filas'><td>" +element.name+"</td><td>" + moment(element.fecha, "YYYY-MM-DD hh:mm A").format("DD-MMM-YY")  + "</td><td>" + moment(element.fecha, "YYYY-MM-DD hh:mm A").format("hh:mm A")  + "</td><td>" + element.accion +"</td></tr>"
                    );
                }
            });     
            $("#modal_bitacora_fmr").modal("show");
        })
        .catch((error) => {
            if (error.response) {
                console.log(error.response.data);
            }
        });

    }else if (opt == 4) {
        var num = 4;
        Swal.fire({
            text: "¿Estas seguro de confirmar este registro?",
            showCancelButton: true,
            confirmButtonText: "Continuar",
            cancelButtonText: "Cancelar",
        }).then((result) => {
            if (result.isConfirmed) {
                axios.post(principalUrl + "registro/estado_resgitro/"+id+"/"+num)
                    .then((respuesta) => {
                        if (tbl == 'tblpdf') {
                            $(row).find('td:eq(4)').text('Confirmado');
                        }else if (tbl == 'tbl_entrenosotras'){                                                       
                            $(row)
                            .find('td:eq(5)')
                            .html(`<img class="center-icon" src="${principalUrl}iconos/confirmado.png">`)
                            .css("background-color", "#00FE1F");
                        }else if (tbl == 'tblseminario' || tbl == 'tblsemifinalizado') {
                            actualizarEstadoSeminarioSinRecargar(row, tbl, num, "Confirmado");
                        }
                        Swal.fire({
                            position: "top-end",
                            icon: "success",
                            title: "Registro Confirmado",
                            showConfirmButton: false,
                            timer: 1200,
                        });
                    })
                    .catch((error) => {
                        if (error.response) {
                            console.log(error.response.data);
                        }
                    });
            } else {
            }
        });
    }else if (opt == 5) {
        var num = 5;
        Swal.fire({
            text: "¿Quieres marcar como no answer el resgitro?",
            showCancelButton: true,
            confirmButtonText: "Continuar",
            cancelButtonText: "Cancelar",
        }).then((result) => {
            if (result.isConfirmed) {
                axios.post(principalUrl + "registro/estado_resgitro/"+id+"/"+num)
                    .then((respuesta) => {
                        if (tbl == 'tblpdf') {
                            $(row).find('td:eq(4)').text('No answer');
                        }else if (tbl == 'tbl_entrenosotras'){
                            $(row)
                            .find('td:eq(5)')
                            .html(`<img class="center-icon" src="${principalUrl}iconos/telefono.png">`)
                            .css("background-color", "#F88503");
                        }else if (tbl == 'tblseminario' || tbl == 'tblsemifinalizado') {
                            actualizarEstadoSeminarioSinRecargar(row, tbl, num, "No answer");
                        }
                        Swal.fire({
                            position: "top-end",
                            icon: "success",
                            title: "Registro no answer",
                            showConfirmButton: false,
                            timer: 1200,
                        });
                    })
                    .catch((error) => {
                        if (error.response) {
                            console.log(error.response.data);
                        }
                    });
            } else {
            }
        });
    }else if (opt == 6) {
        var num = 6;
        Swal.fire({
            text: "¿Quieres marcar como cancelado el resgitro?",
            showCancelButton: true,
            confirmButtonText: "Continuar",
            cancelButtonText: "Cancelar",
        }).then((result) => {
            if (result.isConfirmed) {
                axios.post(principalUrl + "registro/estado_resgitro/"+id+"/"+num)
                    .then((respuesta) => {
                        if (tbl == 'tblpdf') {
                            $(row).find('td:eq(4)').text('Cancelado');
                        }else if (tbl == 'tbl_entrenosotras'){
                            $(row)
                            .find('td:eq(5)')
                            .html(`<img class="center-icon" src="${principalUrl}iconos/botonx.png">`)
                            .css("background-color", "#FE2300");
                        }else if (tbl == 'tblseminario' || tbl == 'tblsemifinalizado') {
                            actualizarEstadoSeminarioSinRecargar(row, tbl, num, "Cancelado");
                        }
                        Swal.fire({
                            position: "top-end",
                            icon: "success",
                            title: "Registro cancelado",
                            showConfirmButton: false,
                            timer: 1200,
                        });
                    })
                    .catch((error) => {
                        if (error.response) {
                            console.log(error.response.data);
                        }
                    });
            } else {
            }
        });
    }

    $(option).prop("selectedIndex", 0);
}

function actualizarEstadoSeminarioSinRecargar(row, tabla, estadoId, estadoTexto) {
    var $fila = $(row);
    var selectorTabla = tabla === "tblsemifinalizado"
        ? "#tbl_seminarios_finalizados"
        : "#registro_clientes_seminarios";
    var $tabla = $(selectorTabla);

    if (!$tabla.length || !$.fn.DataTable.isDataTable($tabla)) {
        return;
    }

    var api = $tabla.DataTable();
    var fila = api.row($fila);

    if (!fila.any()) {
        return;
    }

    var datos = fila.data();

    if (tabla === "tblseminario") {
        datos.estado_id = String(estadoId);
    } else if (tabla === "tblsemifinalizado") {
        datos.estado_reg = estadoTexto;
    }

    fila.data(datos).invalidate();
    api.draw(false);

    var indiceEstado = tabla === "tblseminario" ? 6 : 6;
    var estadoColor = String(estadoId);
    var estilosEstado = {
        "4": { fondo: "#00FE1F", texto: "#4F8A10" },
        "5": { fondo: "#F88503", texto: "#4F8A10" },
        "6": { fondo: "#FE2300", texto: "#4F8A10" },
        "0": { fondo: "#FEE700", texto: "#4F8A10" }
    };
    var estilo = estilosEstado[estadoColor] || estilosEstado["0"];

    api.rows().every(function() {
        var datosFila = this.data();
        if (String(datosFila.id_forms) === String(datos.id_forms)) {
            var nodoFila = this.node();
            $(nodoFila).find("td").eq(indiceEstado)
                .css({
                    "background-color": estilo.fondo,
                    "color": estilo.texto,
                    "font-weight": "bold",
                    "text-align": "center"
                });
        }
    });
}

function abrirModalEditarRegistroSeminario(formId, tabla) {
    var seminarioSelector = tabla === "tblsemifinalizado"
        ? "#seminario_finalizado"
        : "#seminario_disponible";
    var seminarioId = $(seminarioSelector).val();

    if (!seminarioId) {
        Swal.fire({
            icon: "warning",
            text: "Selecciona un seminario antes de editar el registro.",
        });
        return;
    }

    $("#editar_seminario_id").val(seminarioId);
    $("#editar_form_id").val(formId);

    axios.get(principalUrl + "seminarios/" + seminarioId + "/registros/" + formId + "/para-edicion")
        .then(function(respuesta) {
            var datos = respuesta.data.datos || {};

            $("#editar_nombre").val(datos.nombre || "");
            $("#editar_telefono").val(formatearTelefonoEditar(datos.telefono || ""));
            $("#editar_email").val(datos.email || "");
            $("#editar_notas").val(datos.notas || "");
            if (typeof $.fn.modal !== "function") {
                console.error("Bootstrap modal no está disponible.");
                Swal.fire({
                    icon: "error",
                    text: "No se pudo abrir el modal porque Bootstrap no está cargado.",
                });
                return;
            }

            var $modalEditar = $("#modal_editar_registro_seminario");

            if ($modalEditar.parent().get(0) !== document.body) {
                $modalEditar.appendTo("body");
            }

            $modalEditar.modal("show");

            window.setTimeout(function() {
                $modalEditar
                    .addClass("show")
                    .attr("aria-modal", "true")
                    .removeAttr("aria-hidden")
                    .css({
                        display: "block",
                        opacity: "1"
                    });
            }, 0);
        })
        .catch(function(error) {
            console.error("No se pudo cargar el registro para edición.", error);
            var mensaje = error.response && error.response.data && error.response.data.message
                ? error.response.data.message
                : "No se pudo cargar el registro para edición.";
            Swal.fire({
                icon: "error",
                text: mensaje,
            });
        });
}

$('#btnseguimiento').on('click', function() {
    var id = $("#registropre_id").val();
    var datos = new FormData();
    datos.append("id_registro",id); 
    datos.append("txtseguimiento",$("#txtseguimiento").val()); 

    axios.post(principalUrl + "registro/guardar_seguimiento", datos)
    .then((respuesta) => {
        $("#txtseguimiento").val("");
        $("#txtseguimiento").focus();
        lista_seguimientos(id);
        Swal.fire({
            position: "top-end",
            icon: "success",
            title: "Registro creado exitosamente!",
            showConfirmButton: false,
            timer: 1200,
        });
    })
    .catch((error) => {
        if (error.response) {
            console.log(error.response.data);
        }
    });
});

function lista_seguimientos(id){

    axios.post(principalUrl + "registro/listado/" + id)
    .then((respuesta) => {
        $("#tblseguimientos").html("");
        respuesta.data.forEach(function (element) {
            $("#tblseguimientos").append(
                "<tr><td>" +element.name +"</td><td>" +moment(element.fecha, "YYYY-MM-DD HH:mm:ss").format("ddd DD MMM YYYY  hh:mm A")+"</td><td>" +element.seguimiento +"</td></tr>"
            );
        });
    })
    .catch((error) => {
        if (error.response) {
            console.log(error.response.data);
        }
    });
}

$('#seminario_disponible').on('change', function() {
    let seminarioId = $(this).val();
    let mensaje = $("#seminario-registros-mensaje");

    registrosSeminarioSeleccionado = null;
    $("#conteo_seminario td").text("");
    tblformulario_seminarios([]);
    mensaje.addClass("d-none").removeClass("alert-danger").addClass("alert-info").text("");

    if (!seminarioId) {
        return;
    }

    mensaje.removeClass("d-none").text("Cargando registros del seminario...");

    axios.post(principalUrl + "seminarios/" + seminarioId + "/registros")
    .then((respuesta) => {
        if ($("#seminario_disponible").val() !== String(seminarioId)) {
            return;
        }

        registrosSeminarioSeleccionado = respuesta.data;
        mensaje.addClass("d-none").text("");
        mostrarRegistrosSeminario(registrosSeminarioSeleccionado, false);
    })
    .catch((error) => {
        if ($("#seminario_disponible").val() !== String(seminarioId)) {
            return;
        }

        console.error("No se pudieron cargar los registros del seminario.", error);
        let errorMessage = error.response && error.response.data && error.response.data.message
            ? error.response.data.message
            : "No se pudieron cargar los registros del seminario.";
        mensaje
            .removeClass("d-none alert-info")
            .addClass("alert-danger")
            .text(errorMessage);
    });
});

$('#seminario_finalizado').on('change', function() {
    let seminarioId = $(this).val();
    let mensaje = $("#seminario-finalizado-mensaje");

    $("#conteo_seminario_finalizado td").text("");
    tblformulario_seminarios_fin([]);
    mensaje.addClass("d-none").removeClass("alert-danger").addClass("alert-info").text("");

    if (!seminarioId) {
        return;
    }

    mensaje.removeClass("d-none").text("Cargando registros del seminario...");

    axios.post(principalUrl + "seminarios/" + seminarioId + "/registros")
    .then((respuesta) => {
        if ($("#seminario_finalizado").val() !== String(seminarioId)) {
            return;
        }

        mensaje.addClass("d-none").text("");
        mostrarRegistrosSeminario(respuesta.data, true);
    })
    .catch((error) => {
        if ($("#seminario_finalizado").val() !== String(seminarioId)) {
            return;
        }

        console.error("No se pudieron cargar los registros del seminario finalizado.", error);
        let errorMessage = error.response && error.response.data && error.response.data.message
            ? error.response.data.message
            : "No se pudieron cargar los registros del seminario finalizado.";
        mensaje
            .removeClass("d-none alert-info")
            .addClass("alert-danger")
            .text(errorMessage);
    });
});

function mostrarRegistrosSeminario(datosformulario, finalizado) {
    let frmnuevos = [];
    let sin_estado=0;
    let confirmado=0;
    let no_answer=0;
    let cancelado=0;

    datosformulario.map(item => {

        if(item.estado != 0){

            var total_seguimientoform =item.total_seguimiento;
            var fecha_formateada = moment(item.form_date, "YYYY-MM-DD HH:mm:ss").format("ddd DD MMM YYYY hh:mm A");
            if (item.editable && item.registro_editable) {
                frmnuevos.push("EDITABLE:" + JSON.stringify(item.registro_editable) +
                    "\nfecha:" + fecha_formateada +
                    ";id_forms:" + item.form_id +
                    ";total:" + total_seguimientoform +
                    ";estado_reg:" + (item.estado == null ? "null" : item.estado) + ";vacio");
            } else {
                frmnuevos.push(item.form_value+";fecha:"+fecha_formateada+";id_forms:"+item.form_id+";total:"+total_seguimientoform+";estado_reg:"+item.estado+";vacio");
            }
        }
        return;
    });

    var datos_limpios = frmnuevos.map(function(form) {
        if (form.indexOf("EDITABLE:") === 0) {
            var partesEditable = form.split("\n");
            var editable = JSON.parse(partesEditable[0].substring("EDITABLE:".length));
            var elementosEditable = partesEditable.slice(1).join("\n").split(";");
            var cleanEditable = {};

            cleanEditable.Nombre = editable.nombre || "";
            cleanEditable["Teléfono"] = editable.telefono || "";
            cleanEditable.Comentario = editable.notas || "";

            let selectorEditable = finalizado ? "#seminario_finalizado" : "#seminario_disponible";
            cleanEditable.estado = $(selectorEditable + " option:selected").text();

            elementosEditable.forEach(function(elemento) {
                var claveValor = elemento.split(":");
                if (claveValor[0] === "fecha") {
                    cleanEditable.fecha = claveValor[1];
                } else if (claveValor[0] === "id_forms") {
                    cleanEditable.id_forms = claveValor[1];
                } else if (claveValor[0] === "total") {
                    cleanEditable.total = claveValor[1] || 0;
                } else if (claveValor[0] === "estado_reg") {
                    var valorEstadoEditable = claveValor[1];

                    if (valorEstadoEditable == "null") {
                        cleanEditable.estado_reg = "Pendiente";
                        cleanEditable.estado_id = "0";
                        sin_estado++;
                    } else if (valorEstadoEditable == "4") {
                        cleanEditable.estado_reg = "Confirmado";
                        cleanEditable.estado_id = "4";
                        confirmado++;
                    } else if (valorEstadoEditable == "5") {
                        cleanEditable.estado_reg = "No answer";
                        cleanEditable.estado_id = "5";
                        no_answer++;
                    } else if (valorEstadoEditable == "6") {
                        cleanEditable.estado_reg = "Cancelado";
                        cleanEditable.estado_id = "6";
                        cancelado++;
                    }
                }
            });

            return cleanEditable;
        }

        form = form.slice(6, -1);
    
        var elements = form.split(";");

        let cleanData = {};

        elements.forEach(function(element,i) {  
            var keyValue = element.split(":");
            var key = keyValue[keyValue.length - 1].trim().replace(/"/g, '');

            if(key == "Nombre"  ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(key == "Teléfono" ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(key == "estado" ){
                let selector = finalizado ? "#seminario_finalizado" : "#seminario_disponible";
                cleanData[key] = $(selector + " option:selected").text();
            }else if(key == "Comentario" ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(keyValue[0] == "fecha" ){
                var dato = keyValue[0];
                var valor = keyValue[1].split(" ");
                    valor.pop();
                var ordenado = valor[0]+" "+valor[1]+" "+valor[2]+" "+valor[3];   
                cleanData[dato] = ordenado;
            }else if(keyValue[0] == "total" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                if(keyValue[1] == ''){
                    valor = 0;
                }
                cleanData[dato] = valor;
            }else if(keyValue[0] == "id_forms" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                cleanData[dato] = valor;
            }
            else if(keyValue[0] == "estado_reg" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                let valorformat;
                var valor_estado_id = valor;

                if (valor == "null") {
                    valorformat = "Pendiente";
                    valor_estado_id = "0";
                    sin_estado=sin_estado+1;
                } else if(valor == "4") {
                    valorformat = "Confirmado";
                    confirmado=confirmado+1;
                }else if (valor == "5") {
                    valorformat = "No answer";
                    no_answer=no_answer+1;
                }else if (valor == "6") {
                    valorformat = "Cancelado";
                    cancelado=cancelado+1;
                }
                cleanData["estado_id"] = valor_estado_id;

                cleanData[dato] = valorformat;
            }
        });
        return cleanData;
    });


    let conteo = finalizado ? $("#conteo_seminario_finalizado") : $("#conteo_seminario");
    conteo.find('td:eq(0)').text(sin_estado);
    conteo.find('td:eq(1)').text(confirmado);
    conteo.find('td:eq(2)').text(no_answer);
    conteo.find('td:eq(3)').text(cancelado);
    var total = sin_estado+confirmado+cancelado+no_answer;

    conteo.find('td:eq(4)').text(total);

    if (finalizado) {
        tblformulario_seminarios_fin(datos_limpios);
    } else {
        tblformulario_seminarios(datos_limpios);
    }
}

$('#seletc_estados_eliminados').on('change', function() {

    let seminarioId = $('#seletc_estados_eliminados').val();
    tblformulario_seminarios_eliminado([]);
    $("#seminario-eliminado-mensaje")
        .removeClass("alert-danger")
        .addClass("alert-info d-none")
        .text("");
    if (!seminarioId) {
        return;
    }

    axios.post(principalUrl + "seminarios/" + seminarioId + "/registros-eliminados")
    .then((respuesta) => {

    let datosformulario = respuesta.data;
    let frmseminarios_eliminado = [];

    datosformulario.forEach(item => {
        var total_seguimientoform = item.total_seguimiento;
        frmseminarios_eliminado.push(item.form_value+";fecha:"+moment(item.form_date, "YYYY-MM-DD HH:mm:ss").format("ddd DD MMM YYYY hh:mm A")+";id_forms:"+item.form_id+";total:"+total_seguimientoform+";estado_reg: eliminado"+";vacio");
    });

    if (datosformulario.length === 0) {
        $("#seminario-eliminado-mensaje")
            .removeClass("d-none")
            .text("Este seminario no tiene registros eliminados.");
    }


    var datos_seminarios_eliminados = frmseminarios_eliminado.map(function(form) {
        form = form.slice(6, -1);
    
        var elements = form.split(";");
    
        var cleanData = {};
        
        elements.forEach(function(element,i) {
            var keyValue = element.split(":");
            var key = keyValue[keyValue.length - 1].trim().replace(/"/g, '');

            if(key == "Nombre"  ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(key == "Teléfono" ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(key == "estado" ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(key == "Comentario" ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(keyValue[0] == "fecha" ){
                var dato = keyValue[0];

                var valor = keyValue[1].split(" ");
                    valor.pop();
                var ordenado = valor[0]+" "+valor[1]+" "+valor[2]+" "+valor[3];   
                cleanData[dato] = ordenado;
            }else if(keyValue[0] == "total" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                if(keyValue[1] == ''){
                    valor = 0;
                }
                cleanData[dato] = valor;
            }else if(keyValue[0] == "id_forms" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                cleanData[dato] = valor;
            }else if(keyValue[0] == "estado_reg" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                cleanData[dato] = valor == "eliminado" ? "Eliminado" : valor;
            }
        });
    
        return cleanData;
    });

    tblformulario_seminarios_eliminado(datos_seminarios_eliminados);

    })
    .catch((error) => {
        console.error("No se pudieron cargar los registros eliminados del seminario.", error);
        $("#seminario-eliminado-mensaje")
            .removeClass("d-none alert-info")
            .addClass("alert-danger")
            .text("No se pudieron cargar los registros eliminados del seminario.");
    });
});

function exportseminarioexcel(seminario_estado) {
    
    var selector = seminario_estado == 'finalizados'
        ? "#seminario_finalizado"
        : "#seminario_disponible";
    var seminarioId = $(selector).val();
    if (!seminarioId) {
        Swal.fire({
            text: "Selecciona un seminario para exportar sus registros.",
            showCancelButton: false,
            confirmButtonText: "Entiendo",
        });
        return;
    }

    location.href = principalUrl + "seminarios/" + seminarioId + "/exportar-registros";
}



function obtenerDatosGuia() {
  
    axios.post(principalUrl + "registros-pdf")
    .then((respuesta) => {

        let datosformulario = respuesta.data;
        let frmnuevos = [];
        let sin_estado=0;
        let confirmado=0;
        let no_answer=0;
        let cancelado=0;

    datosformulario.map(item => {

        if(item.estado != 0){

            var total_seguimientoform =item.total_seguimiento;
            var fecha_formateada = moment(item.form_date, "YYYY-MM-DD HH:mm:ss").format("ddd DD MMM YYYY hh:mm A");
            frmnuevos.push(item.form_value+";fecha:"+fecha_formateada+";id_forms:"+item.form_id+";total:"+total_seguimientoform+";estado_reg:"+item.estado+";vacio");
        }
        return;
    });

    var datosGuiapdf = frmnuevos.map(function(form) {
        form = form.slice(6, -1);
    
        var elements = form.split(";");
    
        let cleanData = {};
        
        elements.forEach(function(element,i) {  
            var keyValue = element.split(":");
            var key = keyValue[keyValue.length - 1].trim().replace(/"/g, '');

            if(key == "Nombre"  ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(key == "Teléfono" ){
                var formsiguiente = elements[i+1].split(":");
                var valor = formsiguiente[formsiguiente.length - 1].trim().replace(/"/g, '');
                cleanData[key] = valor;
            }else if(keyValue[0] == "fecha" ){
                var dato = keyValue[0];
                var valor = keyValue[1].split(" ");
                    valor.pop();
                var ordenado = valor[0]+" "+valor[1]+" "+valor[2]+" "+valor[3];   
                cleanData[dato] = ordenado;
            }else if(keyValue[0] == "total" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                if(keyValue[1] == ''){
                    valor = 0;
                }
                cleanData[dato] = valor;
            }else if(keyValue[0] == "id_forms" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                cleanData[dato] = valor;
            }
            else if(keyValue[0] == "estado_reg" ){
                var dato = keyValue[0];
                var valor = keyValue[1];
                let valorformat;
                
                if (valor == "null") {
                    valorformat = "";
                    sin_estado=sin_estado+1;
                } else if(valor == "4") {
                    valorformat = "Confirmado";
                    confirmado=confirmado+1;
                }else if (valor == "5") {
                    valorformat = "No answer";
                    no_answer=no_answer+1;
                }else if (valor == "6") {
                    valorformat = "Cancelado";  
                    cancelado=cancelado+1;
                }
                cleanData[dato] = valorformat;
            }
        });
        return cleanData;

     
    }).filter(item => item !== null); 

    $("#contador-guiapdf").find('td:eq(0)').text(sin_estado);
    $("#contador-guiapdf").find('td:eq(1)').text(confirmado);
    $("#contador-guiapdf").find('td:eq(2)').text(no_answer);
    $("#contador-guiapdf").find('td:eq(3)').text(cancelado);
    var total = sin_estado+confirmado+cancelado+no_answer;

    $("#contador-guiapdf").find('td:eq(4)').text(total);

    tbl_guiapdf(datosGuiapdf);

    })
    .catch((error) => {
        if (error.response) {
            console.log(error.response.data);
        }
    });  
}


function tbl_guiapdf(datosSemiPre) {

    var rol_usuario = $("#rol").val();
   var tblfomrguia = $("#tbl_registro_pdf").DataTable();
       tblfomrguia.destroy();

   var tblfomrguia = $("#tbl_registro_pdf").DataTable({
        // language: {
        //     url: "//cdn.datatables.net/plug-ins/1.10.15/i18n/Spanish.json",
        // },
           lengthChange: true,
            lengthMenu: [ [10, 25, 50, 100, -1], [10, 25, 50, 100, "Todos"] ],        
        pageLength: 20,
        bInfo: false,
        order: [[0,"desc"]],
        data: datosSemiPre,
        columns: [
            { data: 'id_forms',
            width: "100px"},
            { data: 'fecha',
            width: "100px" },
            { data: 'Nombre' ,
            width: "100px" },
            { data: 'Teléfono' ,
            width: "100px" },
            
            { data: 'estado_reg',
            width: "50px" },
            { data: "total",
                width: "25px",
                className: "text-center",
                render: function (data, type, row) {
                  //  var id_notacita = row['id'];
                    return `<td>
                    <button type="button" class="btn btn-primary">
                    <i class="bi bi-bell bi-3x icono_notas"></i> <span class="badge badge-light">`+data+`</span>
                    <span class="sr-only">unread messages</span>
                  </button>
                  </td>
                  `;
                },
            },
            { data: "id_forms",
            width: "100px" ,
            render: function (data, type, row) {

                if(rol_usuario === "administrador"){
                return (
                    `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                    , this.closest('tr'),'tblpdf')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="1">Seguimiento</option><option value="2">Eliminar</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                );
                }else if(rol_usuario === "usuario"){
                    return (
                        `<select id="usuario_opcion" onchange="opcioneseminarios(this,` + data +`
                        , this.closest('tr'),'tblpdf')" class="form-control form-select-sm opciones pl-0 pr-0"  placeholder="" style="width: 75% !important;display: initial !important;height: calc(2.05rem + 2px) !important;"><option selected="selected" disabled selected>Acciones</option><option value="1">Seguimiento</option><option value="4">Confirmado</option><option value="5">No answer</option><option value="6">cancelado</option><option value="3">Bitacora</option>  </select>`
                    );
                }
            }
            },
        ],
    });
}
