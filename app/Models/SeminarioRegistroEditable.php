<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SeminarioRegistroEditable extends Model
{
    protected $table = 'seminario_registros_editables';

    protected $fillable = [
        'seminario_id',
        'origen_tipo',
        'origen_id',
        'nombre',
        'telefono',
        'email',
        'notas',
        'activo',
        'creado_por',
        'editado_por',
    ];

    protected $casts = [
        'activo' => 'boolean',
        'origen_id' => 'integer',
    ];

    public function seminario(): BelongsTo
    {
        return $this->belongsTo(Seminario::class);
    }

    public function creador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creado_por');
    }

    public function editor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'editado_por');
    }
}
