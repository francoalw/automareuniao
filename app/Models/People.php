<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class People extends Model
{
    use softDeletes;

    protected $table = 'people';
    protected $fillable = ['name', 'cargo', 'telefone', 'email'];
}
