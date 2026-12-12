import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  Validate,
  type ValidationArguments,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';
import {
  BILLING_PLANS,
  MIN_TRANSACTION_GBP,
  PLATFORM_DOMAIN,
  isPlatformUrl,
  type BillingPlan,
} from '@jessmove/shared';

/**
 * A URL this platform is willing to send a member back to.
 *
 * These three fields are handed to Stripe, and Stripe redirects the
 * member to them after a payment or a billing session. `@IsUrl` accepted
 * any URL anywhere, so a crafted request could end a member's checkout on
 * somebody else's page — arriving one step after a screen about their
 * card, on a journey that began here, with nothing to tell them anything
 * had gone wrong. A page like that can ask for the card again.
 *
 * `@SelfOnly` does not help: the request is the member's own and properly
 * authenticated. Only one field of it was chosen by somebody else.
 *
 * Localhost is allowed only outside production, so a development
 * convenience cannot become a live redirect target.
 */
@ValidatorConstraint({ name: 'isPlatformUrl', async: false })
export class IsPlatformUrlConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return (
      typeof value === 'string' &&
      isPlatformUrl(value, { allowLocalhost: process.env.NODE_ENV !== 'production' })
    );
  }

  defaultMessage(args: ValidationArguments): string {
    return (
      `${args.property} must be a URL on ${PLATFORM_DOMAIN}. Stripe sends the member ` +
      'to this address after paying, so it is refused rather than followed.'
    );
  }
}

export class CheckoutDto {
  @IsString() @MaxLength(120) userId!: string;
  @IsIn(BILLING_PLANS) plan!: BillingPlan;
  @IsOptional() @IsInt() @Min(1) @Max(10_000) quantity?: number;
  @Validate(IsPlatformUrlConstraint) successUrl!: string;
  @Validate(IsPlatformUrlConstraint) cancelUrl!: string;
}

export class TopUpCheckoutDto {
  @IsString() @MaxLength(120) userId!: string;
  /** The £5 floor is enforced here and again in the service. */
  @IsNumber() @Min(MIN_TRANSACTION_GBP) @Max(1000) amountGbp!: number;
  @Validate(IsPlatformUrlConstraint) successUrl!: string;
  @Validate(IsPlatformUrlConstraint) cancelUrl!: string;
}

/**
 * The portal is opened for the caller's own account.
 *
 * `customerId` used to be the only field, taken straight from the body and
 * passed to Stripe — so the request decided whose billing to open. It is
 * now resolved server-side from `userId`, which `@SelfOnly` has already
 * proved belongs to the session.
 */
export class PortalDto {
  @IsString() @MaxLength(120) userId!: string;
  @Validate(IsPlatformUrlConstraint) returnUrl!: string;
}
