
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    const jwtSecret = configService.get<string>('JWT_SECRET');

    if (!jwtSecret) {
      throw new Error('JWT_SECRET est manquant dans le fichier .env');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
    });
  }

  async validate(payload: { sub: number }) {
    const user = await this.usersService.findOne(payload.sub);

    // Vérifier que la vendeuse est toujours autorisée à utiliser son compte.
    if (user.role === 'VENDEUSE' && user.statut !== 'APPROUVEE') {
      const message =
        user.statut === 'BLOQUEE'
          ? 'Votre compte vendeuse a été bloqué. Veuillez contacter l’administration.'
          : user.statut === 'EN_ATTENTE'
            ? 'Votre compte vendeuse est en attente de validation.'
            : 'Votre demande de compte vendeuse a été refusée.';

      throw new UnauthorizedException(message);
    }

    return {
      id: user.id,
      nom: user.nom,
      email: user.email,
      role: user.role,
      statut: user.statut,
    };
  }
}
