<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateSeminarioRegistrosManualesTable extends Migration
{
    public function up()
    {
        Schema::create('seminario_registros_manuales', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('seminario_id');
            $table->unsignedBigInteger('user_id');
            $table->string('nombre');
            $table->string('telefono', 30)->nullable();
            $table->string('email')->nullable();
            $table->text('notas')->nullable();
            $table->timestamps();

            $table->foreign('seminario_id')
                ->references('id')
                ->on('seminarios')
                ->onDelete('restrict');

            $table->foreign('user_id')
                ->references('id')
                ->on('users')
                ->onDelete('restrict');

            $table->index(['seminario_id', 'created_at'], 'seminario_registros_manuales_seminario_fecha_index');
            $table->index(['user_id', 'created_at'], 'seminario_registros_manuales_usuario_fecha_index');
        });
    }

    public function down()
    {
        Schema::dropIfExists('seminario_registros_manuales');
    }
}
