#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "RegisterWidget.generated.h"

class UEditableTextBox;
class UButton;
class UTextBlock;

DECLARE_DYNAMIC_MULTICAST_DELEGATE(FOnSwitchToLogin);

UCLASS()
class GRAD_API URegisterWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	virtual bool Initialize() override;
	virtual void NativeConstruct() override;

	FOnSwitchToLogin OnSwitchToLogin;

private:
	UPROPERTY()
	UEditableTextBox* UsernameBox;

	UPROPERTY()
	UEditableTextBox* PasswordBox;

	UPROPERTY()
	UEditableTextBox* ConfirmPasswordBox;

	UPROPERTY()
	UButton* RegisterButton;

	UPROPERTY()
	UButton* GoToLoginButton;

	UPROPERTY()
	UTextBlock* StatusText;

	UFUNCTION()
	void OnRegisterClicked();

	UFUNCTION()
	void OnGoToLoginClicked();

	void SetStatus(const FString& Message, const FColor& Color);
};
