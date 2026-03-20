<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\softDeletes;

class User_transcriptor extends Model
{
    use softDeletes;

    protected $table = 'user_transcriptors';
    protected $fillable = ['user_id', 'transcricao_id'];
}
