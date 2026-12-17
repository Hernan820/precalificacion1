<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SeminarioRegistroManual extends Model
{
    protected $table = 'seminario_registros_manuales';

    protected $fillable = [
        'seminario_id',
        'user_id',
        'nombre',
        'telefono',
        'email',
        'notas',
    ];

    public function seminario(): BelongsTo
    {
        return $this->belongsTo(Seminario::class);
    }

    public function captador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
