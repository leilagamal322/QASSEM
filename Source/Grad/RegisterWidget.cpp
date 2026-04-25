#include "RegisterWidget.h"

#include "Blueprint/WidgetTree.h"
#include "Components/Border.h"
#include "Components/Button.h"
#include "Components/CanvasPanel.h"
#include "Components/CanvasPanelSlot.h"
#include "Components/EditableTextBox.h"
#include "Components/SizeBox.h"
#include "Components/Spacer.h"
#include "Components/TextBlock.h"
#include "Components/VerticalBox.h"
#include "Components/VerticalBoxSlot.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

static const FString BackendURL = TEXT("http://localhost:3000");

// ---------------------------------------------------------------------------

static void AddToVBox(UVerticalBox* VBox, UWidget* Child, const FMargin& Padding)
{
	UVerticalBoxSlot* Slot = Cast<UVerticalBoxSlot>(VBox->AddChild(Child));
	if (Slot)
	{
		Slot->SetPadding(Padding);
		Slot->SetHorizontalAlignment(HAlign_Fill);
	}
}

static UTextBlock* MakeLabel(UWidgetTree* Tree, const FString& Text, int32 FontSize, const FName& Name)
{
	UTextBlock* TB = Tree->ConstructWidget<UTextBlock>(UTextBlock::StaticClass(), Name);
	TB->SetText(FText::FromString(Text));
	TB->SetColorAndOpacity(FSlateColor(FLinearColor::White));
	FSlateFontInfo Font = TB->GetFont();
	Font.Size = FontSize;
	TB->SetFont(Font);
	return TB;
}

static UButton* MakeButton(UWidgetTree* Tree, const FString& Label,
	const FLinearColor& BtnColor, const FName& Name)
{
	UButton* Btn = Tree->ConstructWidget<UButton>(UButton::StaticClass(), Name);
	Btn->SetBackgroundColor(BtnColor);

	UTextBlock* BtnText = Tree->ConstructWidget<UTextBlock>();
	BtnText->SetText(FText::FromString(Label));
	BtnText->SetColorAndOpacity(FSlateColor(FLinearColor::White));
	BtnText->SetJustification(ETextJustify::Center);
	FSlateFontInfo Font = BtnText->GetFont();
	Font.Size = 16;
	BtnText->SetFont(Font);

	Btn->AddChild(BtnText);
	return Btn;
}

// ---------------------------------------------------------------------------
// Build the entire UI tree in C++
// ---------------------------------------------------------------------------

bool URegisterWidget::Initialize()
{
	if (!Super::Initialize()) return false;

	UCanvasPanel* Root = WidgetTree->ConstructWidget<UCanvasPanel>(
		UCanvasPanel::StaticClass(), TEXT("Root"));
	WidgetTree->RootWidget = Root;

	// Dark background
	UBorder* BG = WidgetTree->ConstructWidget<UBorder>(
		UBorder::StaticClass(), TEXT("BG"));
	BG->SetBrushColor(FLinearColor(0.01f, 0.01f, 0.03f, 0.88f));
	UCanvasPanelSlot* BGSlot = Cast<UCanvasPanelSlot>(Root->AddChild(BG));
	BGSlot->SetAnchors(FAnchors(0, 0, 1, 1));
	BGSlot->SetOffsets(FMargin(0));

	// Centered form wrapper
	USizeBox* FormSize = WidgetTree->ConstructWidget<USizeBox>(
		USizeBox::StaticClass(), TEXT("FormSize"));
	FormSize->SetWidthOverride(420.f);
	UCanvasPanelSlot* FormSlot = Cast<UCanvasPanelSlot>(Root->AddChild(FormSize));
	FormSlot->SetAnchors(FAnchors(0.5f, 0.5f, 0.5f, 0.5f));
	FormSlot->SetAlignment(FVector2D(0.5f, 0.5f));
	FormSlot->SetAutoSize(true);

	// Form panel
	UBorder* Panel = WidgetTree->ConstructWidget<UBorder>(
		UBorder::StaticClass(), TEXT("Panel"));
	Panel->SetBrushColor(FLinearColor(0.04f, 0.04f, 0.08f, 0.96f));
	Panel->SetPadding(FMargin(30.f));
	FormSize->AddChild(Panel);

	UVerticalBox* VBox = WidgetTree->ConstructWidget<UVerticalBox>(
		UVerticalBox::StaticClass(), TEXT("VBox"));
	Panel->AddChild(VBox);

	// --- Title ---
	UTextBlock* Title = MakeLabel(WidgetTree, TEXT("REGISTER"), 28, TEXT("Title"));
	Title->SetJustification(ETextJustify::Center);
	AddToVBox(VBox, Title, FMargin(0, 0, 0, 20));

	// --- Username ---
	AddToVBox(VBox, MakeLabel(WidgetTree, TEXT("Username"), 14, TEXT("UsernameLabel")),
		FMargin(0, 0, 0, 4));

	UsernameBox = WidgetTree->ConstructWidget<UEditableTextBox>(
		UEditableTextBox::StaticClass(), TEXT("UsernameBox"));
	UsernameBox->SetHintText(FText::FromString(TEXT("Choose a username")));
	AddToVBox(VBox, UsernameBox, FMargin(0, 0, 0, 12));

	// --- Password ---
	AddToVBox(VBox, MakeLabel(WidgetTree, TEXT("Password"), 14, TEXT("PasswordLabel")),
		FMargin(0, 0, 0, 4));

	PasswordBox = WidgetTree->ConstructWidget<UEditableTextBox>(
		UEditableTextBox::StaticClass(), TEXT("PasswordBox"));
	PasswordBox->SetHintText(FText::FromString(TEXT("Choose a password")));
	PasswordBox->SetIsPassword(true);
	AddToVBox(VBox, PasswordBox, FMargin(0, 0, 0, 12));

	// --- Confirm Password ---
	AddToVBox(VBox, MakeLabel(WidgetTree, TEXT("Confirm Password"), 14, TEXT("ConfirmLabel")),
		FMargin(0, 0, 0, 4));

	ConfirmPasswordBox = WidgetTree->ConstructWidget<UEditableTextBox>(
		UEditableTextBox::StaticClass(), TEXT("ConfirmPasswordBox"));
	ConfirmPasswordBox->SetHintText(FText::FromString(TEXT("Re-enter password")));
	ConfirmPasswordBox->SetIsPassword(true);
	AddToVBox(VBox, ConfirmPasswordBox, FMargin(0, 0, 0, 20));

	// --- Register button ---
	RegisterButton = MakeButton(WidgetTree, TEXT("Register"),
		FLinearColor(0.15f, 0.6f, 0.3f, 1.f), TEXT("RegisterButton"));
	AddToVBox(VBox, RegisterButton, FMargin(0, 0, 0, 8));

	// --- Go to Login button ---
	GoToLoginButton = MakeButton(WidgetTree, TEXT("Back to Login"),
		FLinearColor(0.25f, 0.25f, 0.3f, 1.f), TEXT("GoToLoginButton"));
	AddToVBox(VBox, GoToLoginButton, FMargin(0, 0, 0, 12));

	// --- Status text ---
	StatusText = MakeLabel(WidgetTree, TEXT(""), 12, TEXT("StatusText"));
	StatusText->SetJustification(ETextJustify::Center);
	AddToVBox(VBox, StatusText, FMargin(0));

	return true;
}

// ---------------------------------------------------------------------------

void URegisterWidget::NativeConstruct()
{
	Super::NativeConstruct();

	if (RegisterButton)
		RegisterButton->OnClicked.AddUniqueDynamic(this, &URegisterWidget::OnRegisterClicked);
	if (GoToLoginButton)
		GoToLoginButton->OnClicked.AddUniqueDynamic(this, &URegisterWidget::OnGoToLoginClicked);
}

// ---------------------------------------------------------------------------
// HTTP register
// ---------------------------------------------------------------------------

void URegisterWidget::OnRegisterClicked()
{
	if (!UsernameBox || !PasswordBox || !ConfirmPasswordBox) return;

	const FString Username = UsernameBox->GetText().ToString().TrimStartAndEnd();
	const FString Password = PasswordBox->GetText().ToString();
	const FString Confirm  = ConfirmPasswordBox->GetText().ToString();

	if (Username.IsEmpty() || Password.IsEmpty())
	{
		SetStatus(TEXT("Username and password are required."), FColor::Red);
		return;
	}
	if (Password != Confirm)
	{
		SetStatus(TEXT("Passwords do not match."), FColor::Red);
		return;
	}

	SetStatus(TEXT("Registering..."), FColor::Yellow);
	RegisterButton->SetIsEnabled(false);

	TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
	Request->SetURL(BackendURL / TEXT("api/register"));
	Request->SetVerb(TEXT("POST"));
	Request->SetHeader(TEXT("Content-Type"), TEXT("application/json"));
	Request->SetContentAsString(FString::Printf(
		TEXT("{\"username\":\"%s\",\"password\":\"%s\"}"), *Username, *Password));

	Request->OnProcessRequestComplete().BindLambda(
		[this](FHttpRequestPtr, FHttpResponsePtr Resp, bool bSuccess)
		{
			if (RegisterButton) RegisterButton->SetIsEnabled(true);

			if (!bSuccess || !Resp.IsValid())
			{
				SetStatus(TEXT("Cannot reach server. Is the backend running?"), FColor::Red);
				return;
			}

			TSharedPtr<FJsonObject> Json;
			TSharedRef<TJsonReader<>> Reader =
				TJsonReaderFactory<>::Create(Resp->GetContentAsString());
			FJsonSerializer::Deserialize(Reader, Json);

			const FString Msg = Json.IsValid()
				? Json->GetStringField(TEXT("message"))
				: TEXT("Unknown error.");

			if (Resp->GetResponseCode() == 201)
			{
				SetStatus(Msg, FColor::Green);
			}
			else
			{
				SetStatus(Msg, FColor::Red);
			}
		});

	Request->ProcessRequest();
}

void URegisterWidget::OnGoToLoginClicked()
{
	OnSwitchToLogin.Broadcast();
}

void URegisterWidget::SetStatus(const FString& Message, const FColor& Color)
{
	if (StatusText)
	{
		StatusText->SetText(FText::FromString(Message));
		StatusText->SetColorAndOpacity(FSlateColor(FLinearColor(Color)));
	}
}
