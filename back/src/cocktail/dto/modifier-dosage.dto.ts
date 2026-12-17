import { IsBoolean, IsOptional } from 'class-validator';
import { QuantiteDto } from '../../commun/dto/quantite.dto';

export class ModifierDosageDto extends QuantiteDto {
  // Absent : on garde la valeur actuelle
  @IsOptional()
  @IsBoolean({ message: 'facultatif doit être vrai ou faux' })
  facultatif?: boolean;
}
